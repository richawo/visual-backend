"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function UserProfile({ userId }: { userId: string }) {
  // Query to get user data
  const user = useQuery(api.users.get, { id: userId });

  // Mutation to update profile
  const updateProfile = useMutation(api.users.updateProfile);

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="profile">
      <h1>{user.name}</h1>
      <p>{user.email}</p>
      <button onClick={() => updateProfile({ userId, name: "New Name" })}>
        Update Name
      </button>
    </div>
  );
}
