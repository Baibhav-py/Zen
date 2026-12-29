export type SessionUser = {
  id: string;
  email?: string | null;
};

export type SessionClient = {
  auth: {
    getUser(): Promise<{
      data: { user: SessionUser | null } | null;
      error: unknown;
    }>;
  };
};

// Verify the user with Supabase Auth. Returns null when signed out or on error.
export async function fetchSessionUser(
  supabase: SessionClient,
): Promise<SessionUser | null> {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      return null;
    }
    return data?.user ?? null;
  } catch {
    return null;
  }
}
