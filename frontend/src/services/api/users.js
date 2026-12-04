import { request } from "./client";

export function updateMe(data) {
  return request("PATCH", "/users/me", data);
}

export function checkUsername(username) {
  return request(
    "GET",
    `/users/username-available?username=${encodeURIComponent(username)}`,
  );
}

export function deleteMe(confirmation) {
  return request("DELETE", "/users/me", { confirmation });
}
