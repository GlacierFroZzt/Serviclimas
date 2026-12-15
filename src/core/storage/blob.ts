import { put, del, get } from "@vercel/blob";

export async function uploadPublicAsset(
  pathname: string,
  body: File | Blob | ArrayBuffer | string,
  contentType?: string
) {
  return put(pathname, body, {
    access: "public",
    addRandomSuffix: true,
    contentType,
    token: process.env.BLOB_READ_WRITE_TOKEN,
  });
}

export async function deletePublicAsset(url: string) {
  await del(url, { token: process.env.BLOB_READ_WRITE_TOKEN });
}

export async function uploadPrivateAsset(
  pathname: string,
  body: File | Blob | ArrayBuffer | string,
  contentType?: string
) {
  return put(pathname, body, {
    access: "private",
    addRandomSuffix: true,
    contentType,
    token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN,
  });
}

export async function getPrivateAsset(pathname: string) {
  return get(pathname, {
    access: "private",
    token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN,
  });
}
