import { request } from "./client";

export function createDocument(data) {
  return request("POST", "/documents", data);
}

export function getDocument(id) {
  return request("GET", `/documents/${id}`);
}

export function updateDocument(id, data) {
  return request("PATCH", `/documents/${id}`, data);
}

export function deleteDocument(id) {
  return request("DELETE", `/documents/${id}`);
}
