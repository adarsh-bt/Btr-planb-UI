import AuthService from "pages/authentication/services/authservice";

export const getToken = () => AuthService.gettoken();

export const setToken = (token) => {
  localStorage.setItem('tokenss', token);
};

export const clearAuth = () => {
  localStorage.removeItem('tokenss');
  localStorage.removeItem('user');
};