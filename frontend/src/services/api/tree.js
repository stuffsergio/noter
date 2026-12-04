import { request } from "./client";

export function getTree() {
  return request("GET", "/tree");
}

export function createFolder(data) {
  return request("POST", "/folders", data);
}

export function updateFolder(id, data) {
  return request("PATCH", `/folders/${id}`, data);
}

export function deleteFolder(id) {
  return request("DELETE", `/folders/${id}`);
}
