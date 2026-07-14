import api from './axios';

export const initiateDonation = async (data) => {
  const response = await api.post('/donation/initiate', data);
  return response.data;
};

export const getDonationHistory = async (params = {}) => {
  const response = await api.get('/donation/history', { params });
  return response.data;
};