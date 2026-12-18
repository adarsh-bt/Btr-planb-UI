import AuthService from "pages/authentication/services/authservice";

export const getToken = () => AuthService.gettoken();

export const setToken = (token) => {
  localStorage.setItem('stoken', token);
};

export const clearAuth = () => {
  localStorage.removeItem('stoken');
  localStorage.removeItem('user');
};