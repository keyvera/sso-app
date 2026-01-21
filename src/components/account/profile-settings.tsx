"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Identity } from "@ory/kratos-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { User, Loader2, AlertCircle } from "lucide-react";
import { frontend_api } from "@/app/kratos";
import { getEmailFromIdentity } from "@/lib/utils/identity";
import { extractKratosErrorMessage } from "@/lib/utils/error-handler";

const profileSchema = z.object({
  email: z.string().email("Invalid email address"),
  firstName: z.string().min(1, "First name is required").max(50, "First name must be less than 50 characters").optional().or(z.literal("")),
  lastName: z.string().min(1, "Last name is required").max(50, "Last name must be less than 50 characters").optional().or(z.literal("")),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

interface ProfileSettingsProps {
  identity: Identity;
}

export function ProfileSettings({ identity }: ProfileSettingsProps) {
  const [loading, setLoading] = useState(false);
  const { t } = useI18n();
  const { addToast } = useToast();

  const traits = identity.traits as { email?: string; name?: { first?: string; last?: string } };
  const email = getEmailFromIdentity(identity) || traits?.email || "";
  const firstName = traits?.name?.first || "";
  const lastName = traits?.name?.last || "";

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      email: email,
      firstName: firstName,
      lastName: lastName,
    },
  });

  const isDirty = form.formState.isDirty;
  const hasErrors = !form.formState.isValid;

  const onSubmit = async (data: ProfileFormValues) => {
    setLoading(true);
    try {
      // Create a settings flow to update profile
      const flowResponse = await frontend_api.createBrowserSettingsFlow(
        {},
        { withCredentials: true }
      );

      const flow = flowResponse.data;

      // Update profile using the settings flow
      await frontend_api.updateSettingsFlow(
        {
          flow: flow.id,
          updateSettingsFlowBody: {
            method: "profile",
            traits: {
              email: data.email,
              name: {
                first: data.firstName,
                last: data.lastName,
              },
            },
          },
        },
        { withCredentials: true }
      );

      addToast({
        title: t("common.success"),
        description: "Profile updated successfully",
        variant: "success",
      });
      
      // Reset form to mark as clean after successful save
      form.reset({
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
      });
    } catch (error: unknown) {
      const errorMessage = extractKratosErrorMessage(error, t("errors.networkError"));
      addToast({
        title: t("common.error"),
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-6">
        <div className="flex items-start gap-4">
          <div className="p-2.5 rounded-lg bg-primary/10 shrink-0">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <CardTitle className="text-xl font-semibold mb-1">Profile Information</CardTitle>
            <CardDescription className="text-sm">
              Update your personal information and contact details
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t("auth.email")}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      {...field}
                      disabled
                      className="bg-muted cursor-not-allowed"
                      aria-label="Email address (cannot be changed)"
                    />
                  </FormControl>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Email address cannot be changed. Contact your administrator if you need to update it.
                  </p>
                  <FormMessage className="text-sm" />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">First Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="John" />
                    </FormControl>
                    <FormMessage className="text-sm" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">Last Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Doe" />
                    </FormControl>
                    <FormMessage className="text-sm" />
                  </FormItem>
                )}
              />
            </div>

            {isDirty && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-[var(--warning-light)] border border-[var(--warning)]/20">
                <AlertCircle className="h-4 w-4 text-[var(--warning)] mt-0.5 shrink-0" />
                <p className="text-xs text-foreground">
                  You have unsaved changes. Don&apos;t forget to save your updates.
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => form.reset()}
                disabled={loading || !isDirty}
                className="min-w-[100px]"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !isDirty || hasErrors}
                className="min-w-[100px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
                    <span aria-live="polite" className="sr-only">Saving profile...</span>
                    Saving...
                  </>
                ) : (
                  t("common.save")
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
