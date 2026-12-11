import axios from 'axios';
import mainapi from 'api/mainapi';

const RegisterService = {
  USER_URL: mainapi.BASE_URL,

  // BASE_URL: 'http://localhost:8081/user-access',

  async getDistricts() {
    try {
      const url = `${this.USER_URL}/user-access/api/districts`;

      const response = await axios.get(url);
      return response.data;
    } catch (err) {
      console.error("District Fetch Error:", err);
      return {
        message: err.response?.data?.message || 'An error occurred while fetching districts.'
      };
    }
  },


  async getTaluks(districtId) {
    try {
      const response = await axios.get(`${this.USER_URL}/user-access/api/districts/${districtId}/taluks`);
      return response.data;
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching taluks.'
      };
    }
  },

  async getDesignations() {
    try {
      const response = await axios.get(`${this.USER_URL}/user-access/api/fetch-designations`);
      return response.data;
    } catch (err) {
      return {
        message: err.response?.data?.message || 'An error occurred while fetching designations.'
      };
    }
  },

  _buildRegistrationError(err, fallbackMessage) {
    if (err.response) {
      const body = err.response.data;
      return {
        success: false,
        status: err.response.status,
        statusCode: body?.statusCode ?? err.response.status,
        message: body?.message || fallbackMessage,
        data: body?.data ?? null,
        isNetworkError: false
      };
    }

    if (err.code === 'ECONNABORTED') {
      return {
        success: false,
        status: null,
        statusCode: null,
        message: 'Request timed out. Please check your connection and try again.',
        data: null,
        isNetworkError: true
      };
    }

    return {
      success: false,
      status: null,
      statusCode: null,
      message: 'Network error. Please check your internet connection and try again.',
      data: null,
      isNetworkError: true
    };
  },

  /**
   * Step 1: Send 6-digit registration OTP to user's mobile number (Plain JSON).
   * POST /user-access/api/user-registration/send-otp
   */

  async sendRegistrationOtp(mobileNumber) {
    try {
      const response = await axios.post(
        `${this.USER_URL}/user-access/api/user-registration/send-otp`,
        { mobileNumber },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      const body = response.data || {};

      return {
        success: true,
        status: response.status,
        statusCode: body.statusCode ?? response.status,
        message: body.message || 'OTP sent successfully.',
        data: {
          challengeId: body.challengeId ?? body.data?.challengeId,
          expiresIn: body.expiresIn ?? body.data?.expiresIn,
          resendAfter: body.resendAfter ?? body.data?.resendAfter
        }
      };

    } catch (err) {
      return this._buildRegistrationError(
        err,
        'Failed to send registration OTP.'
      );
    }
  },


  /**
   * Step 2: Verify 6-digit registration OTP and obtain verificationToken (Plain JSON).
   * POST /user-access/api/user-registration/verify-otp
   */

  async verifyRegistrationOtp({ challengeId, otp }) {
    try {
      const response = await axios.post(
        `${this.USER_URL}/user-access/api/user-registration/verify-otp`,
        { challengeId, otp },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      const body = response.data || {};
      const statusCode = body.statusCode ?? response.status;

      return {
        success: true,
        status: response.status,
        statusCode,
        message: body.message || 'OTP verified successfully.',
        data: {
          challengeId: body.challengeId ?? body.data?.challengeId,
          verificationToken:
            body.verificationToken ?? body.data?.verificationToken
        }
      };

    } catch (err) {
      return this._buildRegistrationError(
        err,
        'OTP verification failed. Please check the OTP and try again.'
      );
    }
  },

  /**
   * Step 3: Complete user registration with pendingSubmissionData + challengeId + verificationToken (Plain JSON).
   * POST /user-access/api/user-registration/complete
   */
  async completeRegistration(registrationPayload) {
    try {
      const response = await axios.post(
        `${this.USER_URL}/user-access/api/user-registration/complete`,
        registrationPayload,
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      const body = response.data || {};
      const statusCode = body.statusCode ?? response.status;
      if (statusCode >= 400) {
        return {
          success: false,
          status: response.status,
          statusCode,
          message: body.message || 'Registration failed.',
          data: body.data ?? null,
          isNetworkError: false
        };
      }

      return {
        success: true,
        status: response.status,
        statusCode,
        message: body.message || 'Registration successfully submitted. Please wait for the approval.',
        data: body.data ?? body.payload ?? null
      };
    } catch (err) {
      return this._buildRegistrationError(err, 'Registration failed. Please try again.');
    }
  }
};

export default RegisterService;
