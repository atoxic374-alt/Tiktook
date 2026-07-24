import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import {
  BulkRemoveRepostsBody,
  BulkRemoveRepostsResponse,
  GetAccountResponse,
  GetSettingsResponse,
  ListActivityResponse,
  ListNotificationsResponse,
  ListRepostsQueryParams,
  ListRepostsResponse,
  ScanAccountResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
} from "@workspace/api-zod";

type Repost = {
  id: string;
  title: string;
  creator: string;
  creatorHandle: string;
  thumbnailUrl: string;
  repostedAt: string;
  status: "pending" | "approved" | "removed" | "skipped";
  reason: string;
};

const reposts: Repost[] = [
  {
    id: "rp-101",
    title: "A tiny room with a big idea",
    creator: "Mina Park",
    creatorHandle: "@minapark",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=640&q=80",
    repostedAt: "2026-07-23T17:12:00.000Z",
    status: "pending",
    reason: "Reposted more than 24 hours ago",
  },
  {
    id: "rp-102",
    title: "The five minute reset",
    creator: "Noah Williams",
    creatorHandle: "@noahbuilds",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=640&q=80",
    repostedAt: "2026-07-21T09:45:00.000Z",
    status: "pending",
    reason: "Matches your cleanup rule",
  },
  {
    id: "rp-103",
    title: "Street food after midnight",
    creator: "Lina Chen",
    creatorHandle: "@linacooks",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=640&q=80",
    repostedAt: "2026-07-18T22:04:00.000Z",
    status: "pending",
    reason: "Reposted more than 24 hours ago",
  },
  {
    id: "rp-104",
    title: "Build a calmer morning",
    creator: "Sora Lewis",
    creatorHandle: "@soralewis",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=640&q=80",
    repostedAt: "2026-07-15T08:30:00.000Z",
    status: "pending",
    reason: "Matches your cleanup rule",
  },
];

const activity = [
  {
    id: "activity-1",
    kind: "scan",
    title: "Repost scan completed",
    detail: "4 items are waiting for your review.",
    createdAt: "2026-07-24T08:42:00.000Z",
  },
  {
    id: "activity-2",
    kind: "security",
    title: "Review-before-remove is active",
    detail: "Nothing can be removed without your confirmation.",
    createdAt: "2026-07-23T19:10:00.000Z",
  },
  {
    id: "activity-3",
    kind: "connection",
    title: "TikTok connection needs setup",
    detail: "Enable the official TikTok connector to connect your account.",
    createdAt: "2026-07-23T18:56:00.000Z",
  },
];

const notifications = [
  {
    id: "notification-1",
    title: "Review queue ready",
    body: "4 reposts were found in the latest scan.",
    createdAt: "2026-07-24T08:42:00.000Z",
    read: false,
    tone: "warning" as const,
  },
  {
    id: "notification-2",
    title: "Your account is protected",
    body: "Batch approval is on. The app will never remove items silently.",
    createdAt: "2026-07-23T19:10:00.000Z",
    read: true,
    tone: "success" as const,
  },
  {
    id: "notification-3",
    title: "Connect TikTok to go live",
    body: "The preview workflow is ready. Enable the official connector for live account data.",
    createdAt: "2026-07-23T18:56:00.000Z",
    read: false,
    tone: "info" as const,
  },
];

let lastScanAt: string | null = "2026-07-24T08:42:00.000Z";
let settings: {
  scanFrequency: "manual" | "daily" | "weekly";
  approvalMode: "batch" | "per_item";
  notifyOnScan: boolean;
  keepAuditLog: boolean;
} = {
  scanFrequency: "daily" as const,
  approvalMode: "batch" as const,
  notifyOnScan: true,
  keepAuditLog: true,
};

const router: IRouter = Router();

router.use((req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  next();
});

router.get("/account", (_req, res) => {
  res.json(
    GetAccountResponse.parse({
      connected: false,
      platform: "TikTok",
      handle: null,
      displayName: null,
      avatarUrl: null,
      connectionNote:
        "TikTok is not connected yet. Enable the official TikTok connector to use live account controls.",
      lastScanAt,
    }),
  );
});

router.post("/account/scan", (req, res) => {
  lastScanAt = new Date().toISOString();
  const pending = reposts.filter((item) => item.status === "pending").length;
  const response = ScanAccountResponse.parse({
    scannedAt: lastScanAt,
    found: reposts.length,
    pending,
    removed: reposts.filter((item) => item.status === "removed").length,
    apiAvailable: false,
    note:
      "Preview scan completed with sample review items. Connect TikTok for live account data.",
  });
  req.log.info({ found: response.found }, "Account scan completed");
  res.json(response);
});

router.get("/reposts", (req, res) => {
  const parsed = ListRepostsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const filtered = parsed.data.status
    ? reposts.filter((item) => item.status === parsed.data.status)
    : reposts;
  res.json(ListRepostsResponse.parse(filtered));
});

router.post("/reposts/bulk-remove", (req, res) => {
  const parsed = BulkRemoveRepostsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const selected = new Set(parsed.data.repostIds);
  const selectedItems = reposts.filter((item) => selected.has(item.id));
  const response = BulkRemoveRepostsResponse.parse({
    removed: 0,
    skipped: selectedItems.length,
    apiAvailable: false,
    note:
      "No items were removed because the official TikTok connector is not enabled. Your selection was kept safe for review.",
  });
  req.log.warn({ requested: selectedItems.length }, "Removal blocked: TikTok connector unavailable");
  res.json(response);
});

router.get("/activity", (_req, res) => {
  res.json(ListActivityResponse.parse(activity));
});

router.get("/notifications", (_req, res) => {
  res.json(ListNotificationsResponse.parse(notifications));
});

router.get("/settings", (_req, res) => {
  res.json(GetSettingsResponse.parse(settings));
});

router.patch("/settings", (req, res) => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  settings = { ...settings, ...parsed.data };
  req.log.info({ settings }, "Automation settings updated");
  res.json(UpdateSettingsResponse.parse(settings));
});

export default router;