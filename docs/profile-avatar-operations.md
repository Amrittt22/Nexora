# Profile avatar storage operations

## Storage cleanup failures

Avatar writes commit the new `avatarPath` in PostgreSQL before attempting to
remove an old object. A cleanup error is logged with its bucket, object path,
and storage error; it does not turn the successful profile update into a failed
operation. Removal likewise clears the database reference before deleting the
object. Failed deletes can leave unreferenced objects in the public `avatars`
bucket.

To recover manually, use an authorized Supabase dashboard session for the
correct development or production project. Query the `User.avatarPath` values
read-only, then compare them with object paths in `avatars`. Consider only
objects older than a retention window (for example, 24 hours), and ensure no
avatar updates are in progress. Delete only objects that are not referenced by
any user, and verify the project/environment before deletion. Never delete an
object's path if any user profile still references it. For uncertain cases,
retain the object and investigate first. This check can be performed
periodically when storage cleanup errors are reported; this feature does not
need a background job.

## Concurrency

Uploads use unique object names and `upsert: false`. Concurrent replacements
can leave an unreferenced object if an earlier request saves after a later
request, but the current cleanup flow does not intentionally delete either
request's newly uploaded object. The database path remains the source of truth;
the manual procedure above safely identifies any orphan. Preventing every
orphan would require conditional updates or serialized writes and is not
available through the current avatar API.

## Content validation and public access

The browser validates declared MIME type and size. This is not image-content
verification: a client can mislabel bytes. The Supabase bucket should enforce
the 2 MiB size limit and `image/jpeg`, `image/png`, and `image/webp` MIME
allowlist, but those metadata restrictions do not prove that an uploaded object
contains a safe image. A public bucket also makes object URLs readable to
anyone who has the URL. Verify the deployed bucket and RLS policies in the
Supabase project before relying on them; those settings are not represented in
this repository.
