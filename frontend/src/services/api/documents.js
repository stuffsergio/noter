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

export function updateMember(documentId, userId, data) {
  return request("PATCH", `/documents/${documentId}/members/${userId}`, data);
}

export function getDocumentInvite(documentId) {
  return request("GET", `/documents/${documentId}/invite`);
}

export function createDocumentInvite(documentId, data) {
  return request("POST", `/documents/${documentId}/invite`, data ?? {});
}

export function updateDocumentInvite(documentId, data) {
  return request("PATCH", `/documents/${documentId}/invite`, data);
}

export function revokeDocumentInvite(documentId) {
  return request("DELETE", `/documents/${documentId}/invite`);
}

export function getInvite(token) {
  return request("GET", `/invites/${encodeURIComponent(token)}`);
}

export function acceptInvite(token) {
  return request("POST", `/invites/${encodeURIComponent(token)}`);
}
