import { lazy } from 'react';

// project import
import Loadable from 'components/Loadable';
import MinimalLayout from 'layout/MinimalLayout';
import Blocked from 'api/Blocked';

// render - login
const AuthLogin = Loadable(lazy(() => import('pages/authentication/forms/login')));
const AuthRegister = Loadable(lazy(() => import('pages/authentication/forms/Register')));

// ==============================|| AUTH ROUTING ||============================== //

const LoginRoutes = {
  path: '/',
  element: <MinimalLayout />,
  children: [
    {
      path: '/login',
      element: <AuthLogin />
    },
    {
      path: '/register',
      element: <AuthRegister />
    },
    {
      path: '/blocked',
      element: <Blocked />
    },
  ]
};

export default LoginRoutes;