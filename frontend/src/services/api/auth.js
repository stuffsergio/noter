import { request } from "./client";

export function register(data) {
  return request("POST", "/auth/register", data);
}

export function login(data) {
  return request("POST", "/auth/login", data);
}

export function logout() {
  return request("POST", "/auth/logout");
}

export function getMe() {
  return request("GET", "/auth/me");
}
