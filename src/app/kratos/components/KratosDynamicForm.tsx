"use client";

import { useMemo, useState, useEffect } from "react";
import { z, ZodTypeAny } from "zod";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UiContainer, UiNode, UiNodeInputAttributes } from "@ory/kratos-client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Form } from "@/components/ui/form";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type RegistrationMethod = "password" | "code" | "oidc" | "passkey" | "profile";

interface KratosDynamicFormProps {
  isRegistrationForm: boolean;
  className?: string;
  registrationMethod: RegistrationMethod;
  kratosUiContainer: UiContainer;
  onSubmit: (requestBody: unknown) => void;
}

const customPasswordNodes: UiNode[] = [
  {
    type: "input",
    group: "default",
    attributes: {
      name: "password",
      type: "password",
      required: true,
      disabled: false,
      node_type: "input",
    },
    messages: [],
    meta: {
      label: {
        id: 0,
        text: "Password",
        type: "info",
        context: { title: "Password" },
      },
    },
  },
  {
    type: "input",
    group: "default",
    attributes: {
      name: "confirmPassword",
      type: "password",
      required: true,
      disabled: false,
      node_type: "input",
    },
    messages: [],
    meta: {
      label: {
        id: 0,
        text: "Confirm Password",
        type: "info",
        context: { title: "Confirm Password" },
      },
    },
  },
];

function nodeToZod(
  node: UiNode
): { key: string; schema?: ZodTypeAny; defaultValue?: unknown } | null {
  const attrs = node.attributes as UiNodeInputAttributes;
  if (!attrs) return null;

  let attributeName = attrs.name || "";
  if (attributeName.startsWith("traits.")) {
    attributeName = attributeName.replace("traits.", "");
  }

  const inputType = attrs.type ?? "text";
  let schema: ZodTypeAny;
  let defaultValue: string | number | boolean = "";

  switch (inputType) {
    case "email":
      schema = z.string().email({ message: "Must be a valid email" });
      break;
    case "tel":
      if (attrs.pattern) {
        try {
          const rx = new RegExp(attrs.pattern);
          schema = z.string().regex(rx, { message: "Invalid phone number" });
        } catch {
          schema = z.string();
        }
      } else {
        schema = z.string().min(7, { message: "Invalid phone number" });
      }
      break;
    case "number":
      schema = z.union([
        z.number(),
        z.string().regex(/^\d+$/, "Must be a number"),
      ]);
      defaultValue = 0;
      break;
    case "hidden":
      schema = z.string();
      defaultValue = attrs.value ?? "";
      break;
    case "password":
      schema = z.string().min(8, { message: "Password must be at least 8 characters" });
      break;
    case "checkbox":
      schema = z.boolean();
      defaultValue = false;
      break;
    case "submit":
      return null;
    default:
      schema = attrs.required ? z.string().min(1) : z.string();
  }

  if (!attrs.required) {
    schema = schema.optional();
  }

  return { key: attributeName, schema, defaultValue };
}

function buildZodSchemaFromNodes(
  nodes: UiNode[],
  registrationMethod: RegistrationMethod,
  isRegistrationForm: boolean
): {
  schema: z.ZodObject<Record<string, ZodTypeAny>>;
  defaults: Record<string, unknown>;
} {
  const shape: Record<string, ZodTypeAny> = {};
  const defaults: Record<string, unknown> = {};

  if (needsPasswordConfirmation(registrationMethod, isRegistrationForm)) {
    shape["password"] = z.string().min(1);
    shape["confirmPassword"] = z.string().min(1);
  }

  for (const node of nodes) {
    const mapped = nodeToZod(node);
    if (!mapped) continue;
    const { key, schema, defaultValue } = mapped;
    if (schema) {
      shape[key] = schema;
      if (defaultValue !== undefined) defaults[key] = defaultValue;
    }
  }

  let schemaObj = z.object(shape);
  if (needsPasswordConfirmation(registrationMethod, isRegistrationForm)) {
    schemaObj = schemaObj.refine(
      (data) => data.password === data.confirmPassword,
      {
        message: "Passwords do not match",
        path: ["confirmPassword"],
      }
    );
  }
  return { schema: schemaObj, defaults };
}

interface NodeFieldProps {
  form: UseFormReturn;
  node: UiNode;
  register: ReturnType<typeof useForm>["register"];
  formErrors: Record<string, unknown>;
}

function NodeField({ form, node, register }: NodeFieldProps) {
  const attrs = node.attributes as UiNodeInputAttributes;
  const rawName = attrs?.name || "";
  const name = rawName.replace("traits.", "");
  const label = node.meta?.label?.text ?? undefined;
  const isHidden = attrs?.type === "hidden";
  const inputType = attrs?.type ?? "text";

  const nodeTitle =
    (node.meta?.label?.context as { title?: string } | undefined)?.title ??
    node.meta?.label?.text ??
    "";

  if (isHidden) {
    const hiddenValue = attrs?.value ?? "";
    const { onChange, onBlur, name: fieldName, ref } = register(name);
    return (
      <input
        type="hidden"
        name={fieldName}
        value={hiddenValue}
        onChange={onChange}
        onBlur={onBlur}
        ref={ref}
      />
    );
  }

  if (inputType === "button") {
    const buttonValue = attrs?.value || "";
    const onClick = attrs?.onclick || "";
    const onClickTrigger = attrs?.onclickTrigger || "";

    if (onClickTrigger === "oryWebAuthnLogin" && onClick) {
      return (
        <Button
          type="button"
          className="w-full"
          onClick={() => {
            try {
              if (typeof window !== "undefined") {
                const windowWithIndex = window as unknown as { [key: string]: unknown };
                const triggerFunc = windowWithIndex[onClickTrigger];
                if (triggerFunc && typeof triggerFunc === "function") {
                  try {
                    const options = JSON.parse(buttonValue);
                    (triggerFunc as (...args: unknown[]) => void)(options);
                  } catch {
                    (triggerFunc as (...args: unknown[]) => void)(buttonValue);
                  }
                } else if (onClick) {
                  // eslint-disable-next-line @typescript-eslint/no-implied-eval
                  new Function(onClick)();
                }
              }
            } catch {
              // WebAuthn trigger failed
            }
          }}
        >
          {label || "Sign in with hardware key"}
        </Button>
      );
    }

    return (
      <Button
        type="button"
        className="w-full"
        onClick={() => {
          if (onClick && typeof window !== "undefined") {
            try {
              // eslint-disable-next-line @typescript-eslint/no-implied-eval
              new Function(onClick)();
            } catch {
              // Button onclick failed
            }
          }
        }}
      >
        {label || buttonValue || "Continue"}
      </Button>
    );
  }

  switch (inputType) {
    case "checkbox":
      return (
        <FormField
          control={form.control}
          name={name}
          render={({ field }) => (
            <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-md border border-border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked)}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel className="text-sm font-medium cursor-pointer">
                  {label}
                </FormLabel>
                {node.messages && node.messages.length > 0 && (
                  <FormDescription>{node.messages[0].text}</FormDescription>
                )}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    case "submit":
      return <Button id={name} {...register(name)} type={inputType} />;
    case "email":
    case "tel":
    case "number":
    case "hidden":
    case "password":
    default:
      return (
        <FormField
          control={form.control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium">
                {label}
                {attrs.required && (
                  <span className="text-destructive ml-1" aria-label="required">
                    *
                  </span>
                )}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  name={name}
                  type={inputType}
                  placeholder={nodeTitle}
                  disabled={attrs.disabled}
                  required={attrs.required}
                />
              </FormControl>
              {node.messages &&
                node.messages.length > 0 &&
                !form.formState.errors[name] && (
                  <FormDescription>{node.messages[0].text}</FormDescription>
                )}
              <FormMessage />
            </FormItem>
          )}
        />
      );
  }
}

export function KratosDynamicForm({
  kratosUiContainer,
  isRegistrationForm,
  registrationMethod,
  className,
  onSubmit,
}: KratosDynamicFormProps) {
  const [submitLoading, setSubmitLoading] = useState(false);

  let nodes: UiNode[] = kratosUiContainer.nodes;

  if (needsPasswordConfirmation(registrationMethod, isRegistrationForm)) {
    nodes = kratosUiContainer.nodes.concat(customPasswordNodes);
  }

  const { schema, defaults } = useMemo(
    () => buildZodSchemaFromNodes(nodes, registrationMethod, isRegistrationForm),
    [nodes, registrationMethod, isRegistrationForm]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onBlur",
  });

  const { register, formState } = form;
  const { errors } = formState;

  useEffect(() => {
    const scriptNodes = nodes.filter((node) => node.type === "script");
    const scripts: HTMLScriptElement[] = [];

    scriptNodes.forEach((node) => {
      const scriptAttrs = node.attributes as {
        src?: string;
        async?: boolean;
        type?: string;
        id?: string;
        nonce?: string;
        integrity?: string;
        crossorigin?: string;
        referrerpolicy?: string;
      };

      if (scriptAttrs.src) {
        const existingScript = document.getElementById(scriptAttrs.id || "");
        if (existingScript) return;

        const script = document.createElement("script");
        script.src = scriptAttrs.src;
        if (scriptAttrs.async) script.async = true;
        if (scriptAttrs.type) script.type = scriptAttrs.type;
        if (scriptAttrs.id) script.id = scriptAttrs.id;
        if (scriptAttrs.nonce) script.nonce = scriptAttrs.nonce;
        if (scriptAttrs.integrity) script.integrity = scriptAttrs.integrity;
        if (scriptAttrs.crossorigin) script.crossOrigin = scriptAttrs.crossorigin;
        if (scriptAttrs.referrerpolicy)
          script.referrerPolicy = scriptAttrs.referrerpolicy as ReferrerPolicy;

        document.head.appendChild(script);
        scripts.push(script);
      }
    });

    return () => {
      scripts.forEach((script) => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      });
    };
  }, [nodes]);

  async function handleFormSubmit() {
    const isValid = await form.trigger();
    if (!isValid) return;

    setSubmitLoading(true);
    try {
      const payload = form.getValues();
      onSubmit(payload);
    } catch {
      // Error handling is done by parent component
    } finally {
      setSubmitLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form
        tabIndex={-1}
        onSubmit={(event) => {
          event.preventDefault();
          handleFormSubmit();
        }}
        className={cn("w-full max-w-lg", className)}
      >
        {nodes.map((node: UiNode, index: number) => {
          const nodeAttrs = node.attributes as UiNodeInputAttributes;
          if (nodeAttrs.type === "submit" || node.type === "script") {
            return null;
          }
          const uniqueKey = `${nodeAttrs.name || "node"}-${node.group || "default"}-${index}`;
          return (
            <NodeField
              form={form}
              key={uniqueKey}
              node={node}
              register={register}
              formErrors={errors}
            />
          );
        })}

        <div className="flex flex-col items-stretch gap-4 mt-6">
          {nodes
            .filter((n) => (n.attributes as UiNodeInputAttributes).type === "submit")
            .map((btnNode: UiNode, index: number) => {
              const btnAttrs = btnNode.attributes as UiNodeInputAttributes;
              const label =
                btnNode.meta?.label?.text ?? btnAttrs.value ?? "Submit";
              const uniqueKey = `${btnAttrs.name || "submit"}-${btnNode.group || "default"}-${btnAttrs.value || ""}-${index}`;
              return (
                <Button
                  key={uniqueKey}
                  value={btnAttrs.value}
                  className="w-full"
                  type="submit"
                  disabled={submitLoading || form.formState.isSubmitting}
                  aria-busy={submitLoading || form.formState.isSubmitting}
                >
                  {submitLoading || form.formState.isSubmitting ? (
                    <>
                      <Loader2
                        className="mr-2 h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span aria-live="polite" className="sr-only">
                        Submitting form...
                      </span>
                      Processing...
                    </>
                  ) : (
                    label
                  )}
                </Button>
              );
            })}

          {nodes.filter(
            (n) => (n.attributes as UiNodeInputAttributes).type === "submit"
          ).length === 0 && (
            <Button
              className="w-full"
              type="submit"
              disabled={submitLoading || form.formState.isSubmitting}
              aria-busy={submitLoading || form.formState.isSubmitting}
            >
              {submitLoading || form.formState.isSubmitting ? (
                <>
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span aria-live="polite" className="sr-only">
                    Submitting form...
                  </span>
                  Processing...
                </>
              ) : (
                "Continue"
              )}
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}

function needsPasswordConfirmation(
  registrationMethod: RegistrationMethod,
  isRegistrationForm: boolean
): boolean {
  return registrationMethod === "password" && isRegistrationForm;
}
