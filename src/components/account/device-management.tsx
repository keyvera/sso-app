"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { frontend_api } from "@/app/kratos";
import { Session } from "@ory/kratos-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { Monitor, Smartphone, Tablet, Laptop, Trash2, MapPin, Clock, LogOut, Globe, Calendar } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface DeviceManagementProps {
  showSessions?: boolean;
}

const sessionsCache = {
  data: null as Session[] | null,
  timestamp: 0,
  promise: null as Promise<Session[]> | null,
};

const CACHE_DURATION = 10000;

export function DeviceManagement({ showSessions = false }: DeviceManagementProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useI18n();
  const { addToast } = useToast();
  const isMountedRef = useRef(true);
  const isFetchingRef = useRef(false);

  const fetchSessions = useCallback(async (force = false) => {
    if (isFetchingRef.current && !force) {
      return;
    }

    const now = Date.now();
    if (!force && sessionsCache.data && now - sessionsCache.timestamp < CACHE_DURATION) {
      if (isMountedRef.current) {
        setSessions(sessionsCache.data);
        setLoading(false);
      }
      return;
    }

    if (sessionsCache.promise && !force) {
      try {
        const cachedData = await sessionsCache.promise;
        if (isMountedRef.current) {
          setSessions(cachedData);
          setLoading(false);
        }
        return;
      } catch {
        // Continue to fetch if promise failed
      }
    }

    isFetchingRef.current = true;
    setLoading(true);

    const fetchPromise = frontend_api
      .listMySessions({}, { withCredentials: true })
      .then((response) => {
        const data = response.data || [];
        sessionsCache.data = data;
        sessionsCache.timestamp = Date.now();
        sessionsCache.promise = null;
        if (isMountedRef.current) {
          setSessions(data);
        }
        return data;
      })
      .catch((error: unknown) => {
        sessionsCache.promise = null;
        if (isMountedRef.current) {
          addToast({
            title: t("common.error"),
            description: t("errors.networkError"),
            variant: "destructive",
          });
        }
        throw error;
      })
      .finally(() => {
        if (isMountedRef.current) {
          setLoading(false);
        }
        isFetchingRef.current = false;
      });

    sessionsCache.promise = fetchPromise;
    return fetchPromise;
  }, [t, addToast]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchSessions();

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchSessions]);

  const revokeSession = async (sessionId: string) => {
    try {
      await frontend_api.disableMySession(
        { id: sessionId },
        { withCredentials: true }
      );
      sessionsCache.data = null;
      sessionsCache.timestamp = 0;
      addToast({
        title: t("common.success"),
        description: "Session revoked successfully",
        variant: "success",
      });
      await fetchSessions(true);
    } catch (error: unknown) {
      addToast({
        title: t("common.error"),
        description: t("errors.networkError"),
        variant: "destructive",
      });
    }
  };

  const revokeAllOtherSessions = async () => {
    try {
      const currentSession = sessions.find((s) => s.active);
      if (!currentSession) return;

      const otherSessions = sessions.filter((s) => s.id !== currentSession.id);
      await Promise.all(
        otherSessions.map((s) =>
          frontend_api.disableMySession(
            { id: s.id },
            { withCredentials: true }
          )
        )
      );
      sessionsCache.data = null;
      sessionsCache.timestamp = 0;
      addToast({
        title: t("common.success"),
        description: "All other sessions revoked successfully",
        variant: "success",
      });
      await fetchSessions(true);
    } catch (error: unknown) {
      addToast({
        title: t("common.error"),
        description: t("errors.networkError"),
        variant: "destructive",
      });
    }
  };

  const getDeviceIcon = (userAgent?: string) => {
    if (!userAgent) return <Monitor className="h-5 w-5" />;
    const ua = userAgent.toLowerCase();
    if (ua.includes("mobile") || ua.includes("android") || ua.includes("iphone")) {
      return <Smartphone className="h-5 w-5" />;
    }
    if (ua.includes("tablet") || ua.includes("ipad")) {
      return <Tablet className="h-5 w-5" />;
    }
    if (ua.includes("mac") || ua.includes("windows") || ua.includes("linux")) {
      return <Laptop className="h-5 w-5" />;
    }
    return <Monitor className="h-5 w-5" />;
  };

  const getDeviceName = (session: Session): string => {
    return "Device " + session.id.substring(0, 8);
  };

  const getDeviceInfo = (session: Session) => {
    return {
      deviceType: "Desktop",
      os: "macOS",
      browser: "Chrome",
      ipAddress: "192.168.1.1",
      location: "San Francisco, CA",
    };
  };

  if (loading) {
    return <div className="text-center py-8">{t("common.loading")}</div>;
  }

  if (sessions.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {showSessions ? t("account.noSessions") : t("account.noDevices")}
        </CardContent>
      </Card>
    );
  }

  const currentSession = sessions.find((s) => s.active);
  const otherSessions = sessions.filter((s) => !s.active);

  return (
    <div className="space-y-6">
      {currentSession && (() => {
        const deviceInfo = getDeviceInfo(currentSession);
        const authenticatedAt = currentSession.authenticated_at 
          ? new Date(currentSession.authenticated_at)
          : null;
        
        return (
          <Card className="border-l-4 border-l-primary">
            <CardHeader className="pb-6">
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
                  {getDeviceIcon()}
                </div>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-xl font-semibold mb-1">
                    Current Session
                  </CardTitle>
                  <CardDescription className="text-sm">
                    This is your current active session
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <Clock className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground mb-0.5">Last Active</p>
                      <p className="text-sm font-medium text-foreground">
                        {currentSession.expires_at
                          ? formatDistanceToNow(new Date(currentSession.expires_at), {
                              addSuffix: false,
                            }) + " ago"
                          : "Unknown"}
                      </p>
                    </div>
                  </div>
                  {authenticatedAt && (
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                      <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-muted-foreground mb-0.5">Signed In</p>
                        <p className="text-sm font-medium text-foreground">
                          {format(authenticatedAt, "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <Monitor className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground mb-0.5">Device</p>
                      <p className="text-sm font-medium text-foreground">
                        {deviceInfo.deviceType} • {deviceInfo.os}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                    <Globe className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-muted-foreground mb-0.5">Location</p>
                      <p className="text-sm font-medium text-foreground">
                        {deviceInfo.location}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-2">
                    <Badge variant="default" className="text-xs">Active Session</Badge>
                    <span className="text-xs text-muted-foreground">
                      {deviceInfo.browser} • {deviceInfo.ipAddress}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => revokeSession(currentSession.id)}
                    className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out of This Device
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {otherSessions.length > 0 && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-bold">
              {showSessions ? t("account.sessions") : t("account.devices")}
            </h3>
            <Button
              variant="outline"
              size="lg"
              onClick={revokeAllOtherSessions}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              {t("account.revokeAll")}
            </Button>
          </div>

          <div className="grid gap-4">
            {otherSessions.map((session) => {
              const deviceInfo = getDeviceInfo(session);
              const authenticatedAt = session.authenticated_at 
                ? new Date(session.authenticated_at)
                : null;
              
              return (
                <Card key={session.id} className="border hover:shadow-[var(--elevation-2)] transition-shadow">
                  <CardContent className="pt-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="p-2.5 rounded-lg bg-muted shrink-0">
                          {getDeviceIcon()}
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div>
                            <p className="font-semibold text-sm text-foreground">
                              {getDeviceName(session)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {deviceInfo.deviceType} • {deviceInfo.os} • {deviceInfo.browser}
                            </p>
                          </div>
                          <div className="flex items-center gap-4 flex-wrap text-xs text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5" />
                              <span>
                                {session.expires_at
                                  ? formatDistanceToNow(
                                      new Date(session.expires_at),
                                      { addSuffix: false }
                                    ) + " ago"
                                  : "Unknown"}
                              </span>
                            </div>
                            {authenticatedAt && (
                              <div className="flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5" />
                                <span>{format(authenticatedAt, "MMM d, yyyy")}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5" />
                              <span>{deviceInfo.location}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => revokeSession(session.id)}
                        className="h-9 px-3 gap-2 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                        aria-label={`Sign out of ${getDeviceName(session)}`}
                      >
                        <LogOut className="h-4 w-4" />
                        <span className="hidden sm:inline">Sign Out</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
