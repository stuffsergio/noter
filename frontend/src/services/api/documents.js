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

export function listMembers(documentId) {
  return request("GET", `/documents/${documentId}/members`);
}

export function addMember(documentId, data) {
  return request("POST", `/documents/${documentId}/members`, data);
}

export function removeMember(documentId, userId) {
  return request("DELETE", `/documents/${documentId}/members/${userId}`);
}
