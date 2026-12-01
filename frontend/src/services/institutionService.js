import apiClient from "./apiClient";

export const institutionService = {
  async createInstitution(payload) {
    const { data } = await apiClient.post("/institutions", payload);
    return data.data.institution;
  },
  async getInstitution(id) {
    const { data } = await apiClient.get(`/institutions/${id}`);
    return data.data;
  },
  async getMembers(id) {
    const { data } = await apiClient.get(`/institutions/${id}/members`);
    return data.data.members;
  },
  async inviteMember(id, payload) {
    const { data } = await apiClient.post(`/institutions/${id}/invitations`, payload);
    return data.data;
  },
  async updateMember(id, memberId, payload) {
    const { data } = await apiClient.patch(`/institutions/${id}/members/${memberId}`, payload);
    return data.data.member;
  },
  async getDepartments(id) {
    const { data } = await apiClient.get(`/institutions/${id}/departments`);
    return data.data.departments;
  },
  async createDepartment(id, payload) {
    const { data } = await apiClient.post(`/institutions/${id}/departments`, payload);
    return data.data.department;
  },
  async getAnalytics(id) {
    const { data } = await apiClient.get(`/institutions/${id}/analytics`);
    return data.data;
  },
};

