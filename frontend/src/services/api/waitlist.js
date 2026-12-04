import { request } from "./client";

export function joinWaitlist(email) {
  return request("POST", "/waitlist", { email });
}

export function getWaitlistCount() {
  return request("GET", "/waitlist/count");
}
