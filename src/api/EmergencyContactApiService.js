import { apiClient } from "./ApiClient";

export const getEmergencyContacts = async (appUserId) =>
  await apiClient.get(`/emergency-contact/app-user/${appUserId}`);

export const addEmergencyContacts = async (data) =>
  await apiClient.post(`/emergency-contact`,data);

export const updateEmergencyContacts = async (data) =>
  await apiClient.put(`/emergency-contact`,data);

export const getEmergencyContactById = async (id) =>
  await apiClient.get(`/emergency-contact/${id}`);

export const deleteEmergencyContact = async (id) =>
  await apiClient.delete(`/emergency-contact/${id}`);