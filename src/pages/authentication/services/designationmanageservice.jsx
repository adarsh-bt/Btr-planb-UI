import axios from 'axios';
import mainapi from 'api/mainapi';
import AuthService from './authservice';

const DesignationManageService = {
  USER_URL: mainapi.USER_API,

  async getDesignations() {
    const token = AuthService.gettoken();
    try {
      const response = await axios.get(`${this.USER_URL}/user-access/api/fetch-designations`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      return { payload: response.data.payload };
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching designations.'
      };
    }
  },

  async getDesignationsManage() {
    const token = AuthService.gettoken();
    try {
      const response = await axios.get(`${this.USER_URL}/user-access/api/fetch-designations-manage`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      return { payload: response.data.payload };
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching designations.'
      };
    }
  },

  async saveOrUpdateDesignation(userData) {
    const token = AuthService.gettoken();
    try {
      const response = await axios.post(`${this.USER_URL}/user-access/api/save-designation`, userData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return { payload: response.data.payload };
    } catch (err) {
      return {
        message: err.response?.data?.message || 'Error saving Designation.'
      };
    }
  }
};

export default DesignationManageService;
