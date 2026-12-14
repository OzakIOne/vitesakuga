import { Effect, Option, Schema } from "effect";

import { SessionService } from "../auth/session.effect";
import {
  MAX_IMAGE_SIZE_BYTES,
  MAX_IMAGES_PER_POST,
  MAX_THUMBNAIL_SIZE_BYTES,
} from "../posts/posts.schema";

const MULTIPART_FIELDS_ALLOWANCE_BYTES = 1024 * 1024;

export const MAX_UPLOAD_REQUEST_BYTES =
  Math.max(
    MAX_THUMBNAIL_SIZE_BYTES,
    MAX_IMAGES_PER_POST * MAX_IMAGE_SIZE_BYTES,
  ) + MULTIPART_FIELDS_ALLOWANCE_BYTES;

export type UploadRequestRejection = {
  readonly message: string;
  readonly status: 401 | 403 | 411 | 413;
  readonly tag: string;
};

const ContentLength = Schema.NumberFromString.pipe(
  Schema.check(Schema.isInt(), Schema.isGreaterThanOrEqualTo(0)),
);

const decodeContentLength = Schema.decodeUnknownOption(ContentLength);

const contentLengthRejection = (
  header: string | null,
): Option.Option<UploadRequestRejection> => {
  const contentLength = decodeContentLength(header);
  if (Option.isNone(contentLength)) {
    return Option.some({
      message: "Upload requests must declare a valid Content-Length",
      status: 411,
      tag: "LengthRequiredError",
    });
  }
  if (contentLength.value > MAX_UPLOAD_REQUEST_BYTES) {
    return Option.some({
      message: `Upload requests must not exceed ${MAX_UPLOAD_REQUEST_BYTES / (1024 * 1024)} MB`,
      status: 413,
      tag: "PayloadTooLargeError",
    });
  }
  return Option.none();
};

export const findUploadRequestRejection = Effect.fn(
  "findUploadRequestRejection",
)(function* (input: {
  readonly allowedOrigin: string;
  readonly request: Request;
}) {
  if (
    input.request.headers.get("origin") !== new URL(input.allowedOrigin).origin
  ) {
    return Option.some<UploadRequestRejection>({
      message: "Upload requests must come from this site",
      status: 403,
      tag: "ForbiddenError",
    });
  }

  const sizeRejection = contentLengthRejection(
    input.request.headers.get("content-length"),
  );
  if (Option.isSome(sizeRejection)) {
    return sizeRejection;
  }

  const sessions = yield* SessionService;
  const session = yield* sessions.getSession();
  if (session === null) {
    return Option.some<UploadRequestRejection>({
      message: "You must be signed in to upload",
      status: 401,
      tag: "UnauthorizedError",
    });
  }
  return Option.none<UploadRequestRejection>();
});
