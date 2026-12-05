import * as api from "./api";
import * as mocks from "./mocks";

const services = import.meta.env.VITE_USE_MOCKS === "true" ? mocks : api;

export const joinWaitlist = services.joinWaitlist;
export const getWaitlistCount = services.getWaitlistCount;
export const register = services.register;
export const login = services.login;
export const logout = services.logout;
export const getMe = services.getMe;
export const updateMe = services.updateMe;
export const checkUsername = services.checkUsername;
export const deleteMe = services.deleteMe;
export const getTree = services.getTree;
export const createFolder = services.createFolder;
export const updateFolder = services.updateFolder;
export const deleteFolder = services.deleteFolder;
export const createDocument = services.createDocument;
export const getDocument = services.getDocument;
export const updateDocument = services.updateDocument;
export const deleteDocument = services.deleteDocument;
export const listMembers = services.listMembers;
export const addMember = services.addMember;
export const removeMember = services.removeMember;
