// 100% offline local demo API service
export function setUnauthorizedHandler() {}

export const authApi = {
  register: async (payload) => ({
    token: 'local-demo-token',
    user: {
      _id: 'demo_user_1',
      name: payload.name || 'Demo User',
      email: payload.email || 'demo@nexora.local',
    },
  }),
  login: async (payload) => ({
    token: 'local-demo-token',
    user: {
      _id: 'demo_user_1',
      name: payload.name || 'Demo User',
      email: payload.email || 'demo@nexora.local',
    },
  }),
  getMe: async () => ({
    user: {
      _id: 'demo_user_1',
      name: 'Demo User',
      email: 'demo@nexora.local',
    },
  }),
  updateProfile: async (_token, payload) => ({
    user: {
      _id: 'demo_user_1',
      name: payload.name || 'Demo User',
      email: 'demo@nexora.local',
    },
  }),
};
