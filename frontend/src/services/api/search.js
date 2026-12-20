import { request } from "./client";

export function searchDocuments(q) {
  const query = typeof q === "string" ? q : "";
  return request("GET", `/search?q=${encodeURIComponent(query)}`);
}
