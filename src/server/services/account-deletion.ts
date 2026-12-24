import { eq, inArray, sql } from "drizzle-orm";
import { drizzleDb } from "../db";
import {
  activityLogs,
  assessmentAttempts,
  chatMessages,
  chatSessions,
  children,
  communityComments,
  communityLikes,
  communityPosts,
  consultations,
  dailyProgresses,
  detailedFoodLogs,
  deviceTokens,
  foodLogs,
  gameSessions,
  growthMeasurements,
  guardians,
  notifications,
  nutritionTargets,
  reminders,
  screeningRecords,
} from "../db/schema";

export interface CommunityCounterDecrements {
  commentDecrements: Map<string, number>;
  likeDecrements: string[];
}

/**
 * Computes commentCount and likeCount decrements for community posts authored
 * by other guardians when a guardian's comments and likes are removed.
 * Posts owned by the deleted guardian are excluded because they are deleted.
 */
export function computeCommunityCounterDecrements(opts: {
  ownedPostIds: string[];
  commentPostIds: string[];
  likedPostIds: string[];
}): CommunityCounterDecrements {
  const owned = new Set(opts.ownedPostIds);

  const commentDecrements = new Map<string, number>();
  for (const postId of opts.commentPostIds) {
    if (owned.has(postId)) continue;
    commentDecrements.set(postId, (commentDecrements.get(postId) ?? 0) + 1);
  }

  const likeDecrementSet = new Set<string>();
  for (const postId of opts.likedPostIds) {
    if (owned.has(postId)) continue;
    likeDecrementSet.add(postId);
  }

  return {
    commentDecrements,
    likeDecrements: Array.from(likeDecrementSet),
  };
}

/**
 * Permanently deletes a guardian account and all personal / child-dependent
 * records inside a single database transaction, while anonymizing research
 * tables (GameSession, AssessmentAttempt) and keeping community counters in sync.
 *
 * Returns `true` if the guardian row was deleted, or `false` if not found.
 */
export async function deleteGuardianAccount(guardianId: string): Promise<boolean> {
  return await drizzleDb.transaction(async (tx) => {
    const childRows = await tx
      .select({ id: children.id })
      .from(children)
      .where(eq(children.guardianId, guardianId));
    const childIds = childRows.map((row) => row.id);

    // 1. Delete all child-dependent records before removing Child rows
    if (childIds.length > 0) {
      const sessionRows = await tx
        .select({ id: chatSessions.id })
        .from(chatSessions)
        .where(inArray(chatSessions.childId, childIds));
      const chatSessionIds = sessionRows.map((row) => row.id);

      if (chatSessionIds.length > 0) {
        await tx
          .delete(chatMessages)
          .where(inArray(chatMessages.sessionId, chatSessionIds));
        await tx
          .delete(chatSessions)
          .where(inArray(chatSessions.id, chatSessionIds));
      }

      await tx
        .delete(dailyProgresses)
        .where(inArray(dailyProgresses.childId, childIds));
      await tx.delete(foodLogs).where(inArray(foodLogs.childId, childIds));
      await tx
        .delete(detailedFoodLogs)
        .where(inArray(detailedFoodLogs.childId, childIds));
      await tx
        .delete(nutritionTargets)
        .where(inArray(nutritionTargets.childId, childIds));
      await tx
        .delete(growthMeasurements)
        .where(inArray(growthMeasurements.childId, childIds));
      await tx
        .delete(activityLogs)
        .where(inArray(activityLogs.childId, childIds));
      await tx
        .delete(screeningRecords)
        .where(inArray(screeningRecords.childId, childIds));
      await tx
        .update(reminders)
        .set({ childId: null })
        .where(inArray(reminders.childId, childIds));
      await tx
        .update(gameSessions)
        .set({ childId: null })
        .where(inArray(gameSessions.childId, childIds));
      await tx
        .update(assessmentAttempts)
        .set({ childId: null })
        .where(inArray(assessmentAttempts.childId, childIds));
    }

    // 2. Clean up community content & keep other users' post counters accurate
    const [ownedPostRows, commentRows, likeRows] = await Promise.all([
      tx
        .select({ id: communityPosts.id })
        .from(communityPosts)
        .where(eq(communityPosts.guardianId, guardianId)),
      tx
        .select({ postId: communityComments.postId })
        .from(communityComments)
        .where(eq(communityComments.guardianId, guardianId)),
      tx
        .select({ postId: communityLikes.postId })
        .from(communityLikes)
        .where(eq(communityLikes.guardianId, guardianId)),
    ]);

    const { commentDecrements, likeDecrements } =
      computeCommunityCounterDecrements({
        ownedPostIds: ownedPostRows.map((row) => row.id),
        commentPostIds: commentRows.map((row) => row.postId),
        likedPostIds: likeRows.map((row) => row.postId),
      });

    await tx
      .delete(communityComments)
      .where(eq(communityComments.guardianId, guardianId));
    await tx
      .delete(communityLikes)
      .where(eq(communityLikes.guardianId, guardianId));
    await tx
      .delete(communityPosts)
      .where(eq(communityPosts.guardianId, guardianId));

    for (const [postId, count] of commentDecrements.entries()) {
      await tx
        .update(communityPosts)
        .set({
          commentCount: sql`GREATEST(${communityPosts.commentCount} - ${count}, 0)`,
        })
        .where(eq(communityPosts.id, postId));
    }

    if (likeDecrements.length > 0) {
      await tx
        .update(communityPosts)
        .set({
          likeCount: sql`GREATEST(${communityPosts.likeCount} - 1, 0)`,
        })
        .where(inArray(communityPosts.id, likeDecrements));
    }

    // 3. Delete guardian-level dependent records & anonymize research data
    await tx
      .delete(screeningRecords)
      .where(eq(screeningRecords.guardianId, guardianId));
    await tx.delete(reminders).where(eq(reminders.guardianId, guardianId));
    await tx
      .delete(consultations)
      .where(eq(consultations.guardianId, guardianId));
    await tx
      .delete(notifications)
      .where(eq(notifications.guardianId, guardianId));
    await tx
      .delete(deviceTokens)
      .where(eq(deviceTokens.guardianId, guardianId));
    await tx
      .update(gameSessions)
      .set({ guardianId: null })
      .where(eq(gameSessions.guardianId, guardianId));
    await tx
      .update(assessmentAttempts)
      .set({ guardianId: null })
      .where(eq(assessmentAttempts.guardianId, guardianId));

    // 4. Delete children & guardian account
    if (childIds.length > 0) {
      await tx.delete(children).where(eq(children.guardianId, guardianId));
    }

    const deleted = await tx
      .delete(guardians)
      .where(eq(guardians.id, guardianId))
      .returning({ id: guardians.id });

    return deleted.length > 0;
  });
}
