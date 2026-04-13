import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000';

export const fetchStocks = async () => {
  const response = await axios.get(`${API_BASE_URL}/stocks`);
  return response.data;
};

export const fetchStockDetail = async (symbol) => {
  const response = await axios.get(`${API_BASE_URL}/stock-detail/${symbol}`);
  return response.data;
};

export const runSimulation = async (payload) => {
  const response = await axios.post(`${API_BASE_URL}/simulate`, payload);
  return response.data;
};

export const saveHistory = async (symbol) => {
  const response = await axios.post(`${API_BASE_URL}/history`, { symbol });
  return response.data;
};

export const authenticate = async (email, password, action) => {
  const response = await axios.post(`${API_BASE_URL}/auth`, { email, password, action });
  return response.data;
};

export const emailReport = async (email, results) => {
  const response = await axios.post(`${API_BASE_URL}/api/email-report`, { email, results });
  return response.data;
};

export const changePassword = async (email, current_password, new_password) => {
  const response = await axios.post(`${API_BASE_URL}/change-password`, { email, current_password, new_password });
  return response.data;
};

export const getUserDetails = async (email) => {
  const response = await axios.post(`${API_BASE_URL}/user-details`, { email });
  return response.data;
};
