import { useCallback, useEffect, useState } from 'react';
import { getPublicSupabaseClient } from '../lib/supabaseClient';
import { useDownloadCounter } from './useDownloadCounter';
import { useToast } from './useToast';

export interface PublicProfileState {
  displayName: string;
  avatarUrl: string | null;
  showPublic: boolean;
}

export function useDownloaderProfile() {
  const supabase = getPublicSupabaseClient();
  const { setLatestDownloaderSnapshot } = useDownloadCounter();
  const { showToast } = useToast();

  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(Boolean(supabase));
  const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);
  const [profile, setProfile] = useState<PublicProfileState | null>(null);

  const loadOwnProfile = useCallback(async () => {
    if (!supabase) {
      setIsLoadingProfile(false);
      return;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setIsSignedIn(false);
        setProfile(null);
        return;
      }

      setIsSignedIn(true);
      const user = session.user;
      const metaName =
        (user.user_metadata?.full_name as string | undefined) ||
        (user.user_metadata?.name as string | undefined) ||
        'Bible Nova Reader';
      const metaAvatar =
        (user.user_metadata?.avatar_url as string | undefined) ||
        (user.user_metadata?.picture as string | undefined) ||
        null;

      const { data } = await supabase
        .from('profiles')
        .select('display_name,avatar_url,show_public_download_activity')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        setProfile({
          displayName: data.display_name,
          avatarUrl: data.avatar_url ?? metaAvatar,
          showPublic: Boolean(data.show_public_download_activity),
        });
      } else {
        setProfile({
          displayName: metaName,
          avatarUrl: metaAvatar,
          showPublic: false,
        });
      }
    } finally {
      setIsLoadingProfile(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    void loadOwnProfile();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void loadOwnProfile();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, loadOwnProfile]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/download`,
      },
    });
    if (error) {
      showToast({
        variant: 'warning',
        title: 'Sign-in unavailable',
        description: 'Could not start sign-in right now. Your downloads remain anonymous.',
      });
    }
  }, [supabase, showToast]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setIsSignedIn(false);
    setProfile(null);
    showToast({
      variant: 'info',
      title: 'Signed out',
      description: 'Future downloads will be recorded anonymously.',
    });
  }, [supabase, showToast]);

  const togglePublicVisibility = useCallback(
    async (nextShowPublic: boolean) => {
      if (!supabase || !profile || isUpdatingVisibility) return;
      setIsUpdatingVisibility(true);

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) return;

        const response = await fetch('/api/downloads', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            showPublic: nextShowPublic,
            displayName: profile.displayName,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update visibility');
        }

        const data = (await response.json()) as {
          ok: boolean;
          profile?: {
            display_name: string;
            avatar_url: string | null;
            show_public_download_activity: boolean;
          };
          latestDownloader?: {
            is_anonymous: boolean;
            display_name: string;
            avatar_url: string | null;
            downloaded_at: string | null;
          } | null;
        };

        if (data.profile) {
          setProfile({
            displayName: data.profile.display_name,
            avatarUrl: data.profile.avatar_url,
            showPublic: data.profile.show_public_download_activity,
          });
        } else {
          setProfile((prev) => (prev ? { ...prev, showPublic: nextShowPublic } : prev));
        }

        if (data.latestDownloader !== undefined) {
          setLatestDownloaderSnapshot(data.latestDownloader);
        }

        showToast({
          variant: 'success',
          title: nextShowPublic ? 'Public profile visibility enabled' : 'Privacy mode enabled',
          description: nextShowPublic
            ? 'Your display name can appear as Latest Downloader when you download.'
            : 'Your downloads will show as Anonymous Downloader.',
        });
      } catch {
        showToast({
          variant: 'warning',
          title: 'Could not save preference',
          description: 'Please try again in a moment.',
        });
      } finally {
        setIsUpdatingVisibility(false);
      }
    },
    [supabase, profile, isUpdatingVisibility, setLatestDownloaderSnapshot, showToast]
  );

  return {
    authAvailable: Boolean(supabase),
    isSignedIn,
    isLoadingProfile,
    isUpdatingVisibility,
    profile,
    signInWithGoogle,
    signOut,
    togglePublicVisibility,
  };
}
