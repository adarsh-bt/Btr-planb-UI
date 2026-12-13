import mainapi from 'api/mainapi';
import axios from 'axios';
import AuthService from './authservice';



const USER_URL = mainapi.USER_API

const BASE_URL = mainapi.USER_API;

const roleManageService = {

  async getAllSchemes() {
    const token = AuthService.gettoken();
    try {
      const response = await axios.get(`${BASE_URL}/user-access/api/user-approval/fetch/schemes`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      return response.data.payload; // ✅ return only the payload array
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching schemes.'
      };
    }
  },

  async getRoles(schemeId) {
    const token = AuthService.gettoken();
    console.log('token', token);
    try {
      const response = await axios.get(`${BASE_URL}/user-access/api/user-approval/fetch/schemes/${schemeId}/roles`, {
        headers: {
          Authorization: `Bearer ${token}` // Add token in Authorization header
        }
      });
      return response.data;
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching roles.'
      };
    }
  },

  async getPermissions(schemeId) {
    const token = AuthService.gettoken();
    console.log('token', token);
    try {
      const response = await axios.get(`${BASE_URL}/user-access/api/user-approval/fetch/permissions/${schemeId}`, {
        headers: {
          Authorization: `Bearer ${token}` // Add token in Authorization header
        }
      });
      return response.data;
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching permissions.'
      };
    }
  },



  async fetchRoleById(roleId) {
    const token = AuthService.gettoken();
    try {
      const response = await axios.get(
        `${BASE_URL}/user-access/api/user-approval/fetch/role/${roleId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data.payload;
    } catch (err) {
      return { message: err.response?.data?.message || 'Error fetching role details.' };
    }
  },


  async saveOrUpdateRole(userData) {
    const token = AuthService.gettoken();
    try {
      const response = await axios.post(`${BASE_URL}/user-access/api/user-approval/save-role-permissions`, userData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (err) {
      return { message: err.response?.data?.message || 'Error saving role.' };
    }
  }
};

export default roleManageService;
