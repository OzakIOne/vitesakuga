CREATE INDEX "playlist_posts_post_idx" ON "playlist_posts" ("post_id");--> statement-breakpoint
CREATE INDEX "playlist_posts_playlist_position_idx" ON "playlist_posts" ("playlist_id","position");--> statement-breakpoint
ALTER TABLE "playlist_posts" ADD CONSTRAINT "playlist_posts_post_id_posts_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "post_edits" ADD CONSTRAINT "post_edits_resolvedBy_user_id_fkey" FOREIGN KEY ("resolvedBy") REFERENCES "user"("id") ON DELETE SET NULL;