CREATE TABLE "public"."registration_waitlist" (
    "userId" UUID NOT NULL,
    "queuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedAt" TIMESTAMP(3),
    "uniVerifiedAt" TIMESTAMP(3),
    "verificationHash" TEXT,
    "verificationExpiresAt" TIMESTAMP(3),
    "verificationRequestedAt" TIMESTAMP(3),
    CONSTRAINT "registration_waitlist_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "registration_waitlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "registration_waitlist_verificationHash_key" ON "public"."registration_waitlist"("verificationHash");
CREATE INDEX "registration_waitlist_assignedAt_queuedAt_userId_idx" ON "public"."registration_waitlist"("assignedAt", "queuedAt", "userId");

ALTER TABLE "public"."registration_waitlist" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "public"."registration_waitlist" FROM PUBLIC, anon, authenticated;
