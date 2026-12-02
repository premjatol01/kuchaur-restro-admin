import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function PermissionGuard({ children, requiredPerm, adminOnly = false }) {
  const { user } = useAuth();

  // If user is owner or super_admin or admin role, full access
  if (!user?.isStaff && (user?.isOwner || user?.roleId === "admin" || user?.role === "super_admin")) {
    return children;
  }

  // If page is strictly adminOnly, block staff
  if (adminOnly && user?.isStaff) {
    return <Navigate to="/" replace />;
  }

  // If specific permission is required, check staff permissions
  if (requiredPerm && (!Array.isArray(user?.permissions) || !user.permissions.includes(requiredPerm))) {
    return <Navigate to="/" replace />;
  }

  return children;
}
