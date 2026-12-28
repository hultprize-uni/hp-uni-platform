"use client";

import Link from "next/link";
import { useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CircleAlert,
  Crown,
  LoaderCircle,
  Plus,
  Trash2,
  User,
  Users,
} from "lucide-react";

import {
  PROJECT_DESCRIPTION_MAX,
  teamRegistrationSchema,
  TeamRegistrationFormValues,
} from "@/lib/validations/team-schema";
import { emptyMatchProfile } from "@/lib/matchmaking/profile";
import { MatchProfileFields } from "@/components/forms/match-profile-fields";
import { registerTeamAction } from "@/lib/actions/team-registration";
import { RegistrationConfirmation } from "@/components/forms/registration-confirmation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const MAX_MEMBERS = 4;

const emptyMember = { fullName: "", email: "", universityCode: "", phone: "" };

const defaultValues: TeamRegistrationFormValues = {
  registrationType: "TEAM",
  teamName: "",
  projectDescription: "",
  members: [emptyMember],
  leaderIndex: 0,
};

const memberFields = [
  { name: "fullName", label: "Nombre completo", type: "text", autoComplete: "name", placeholder: "Ana Torres Quispe", maxLength: 120 },
  { name: "email", label: "Correo electrónico", type: "email", autoComplete: "email", placeholder: "ana.torres@uni.pe", maxLength: 254 },
  { name: "universityCode", label: "Código UNI (opcional)", type: "text", autoComplete: "off", placeholder: "20231234A", maxLength: 9 },
  { name: "phone", label: "Celular", type: "tel", autoComplete: "tel", placeholder: "987654321", maxLength: 20 },
] as const;

type ServerError = { message: string; details?: string[] };
type Confirmation = { message: string; emails: string[]; leaderEmail: string | null };

export function RegisterTeamForm(contact: { contactEmail: string | null; whatsappUrl: string | null }) {
  const [serverError, setServerError] = useState<ServerError | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const form = useForm<TeamRegistrationFormValues>({
    resolver: zodResolver(teamRegistrationSchema),
    defaultValues,
    // Valida al salir de cada campo y, desde ahí, en cada cambio (RF-21, RNF-03).
    mode: "onTouched",
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    trigger,
    formState: { errors, isSubmitting, isSubmitted },
  } = form;

  const { fields, append, remove } = useFieldArray({ control, name: "members" });

  const registrationType = useWatch({ control, name: "registrationType" });
  const isTeam = registrationType === "TEAM";
  const members = useWatch({ control, name: "members" });
  const leaderIndex = useWatch({ control, name: "leaderIndex" }) ?? 0;
  const canChooseLeader = isTeam && fields.length > 1;

  // La regla UNI y el límite de integrantes llegan como error del arreglo completo. Se muestran
  // desde el primer intento de envío, para no advertir sobre integrantes que aún no se completan.
  const membersError = isSubmitted ? (errors.members?.root?.message ?? errors.members?.message) : undefined;

  function changeRegistrationType(value: TeamRegistrationFormValues["registrationType"]) {
    setValue("registrationType", value, { shouldValidate: false });
    if (value === "INDIVIDUAL") {
      // Una inscripción individual es de una sola persona y no lleva nombre de equipo.
      if (fields.length > 1) remove(fields.slice(1).map((_, index) => index + 1));
      setValue("leaderIndex", 0);
      setValue("teamName", "", { shouldValidate: false });
      setValue("projectDescription", "", { shouldValidate: false });
      form.clearErrors(["teamName", "projectDescription"]);
      setValue("matchProfile", { ...emptyMatchProfile });
    } else {
      setValue("matchProfile", undefined);
      form.clearErrors("matchProfile");
    }
  }

  // El liderazgo sigue a la misma persona al quitar a otra; si se quita al líder, pasa al primero.
  function removeMember(index: number) {
    remove(index);
    if (index === leaderIndex) setValue("leaderIndex", 0);
    else if (index < leaderIndex) setValue("leaderIndex", leaderIndex - 1);
    revalidateMembers();
  }

  // Las reglas sobre el conjunto de integrantes (UNI, repetidos) no se recalculan al editar un solo
  // campo: mientras el aviso esté visible, se revalida todo el arreglo para retirarlo al corregir.
  function revalidateMembers() {
    if (membersError) void trigger("members");
  }

  async function onSubmit(values: TeamRegistrationFormValues) {
    setServerError(null);

    let response: Awaited<ReturnType<typeof registerTeamAction>>;
    try {
      response = await registerTeamAction(values);
    } catch {
      // Falla de red o del servidor antes de que la acción pueda responder.
      setServerError({
        message: "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
      });
      return;
    }

    if (response.success) {
      setConfirmation({
        message: response.message,
        emails: values.members.map((member) => member.email),
        leaderEmail: values.registrationType === "TEAM" ? values.members[values.leaderIndex ?? 0].email : null,
      });
      reset(defaultValues);
      return;
    }

    const details = response.errors ? Object.values(response.errors).flat() : undefined;
    setServerError({ message: response.message, details });
  }

  if (confirmation) {
    return <RegistrationConfirmation {...confirmation} {...contact} onRestart={() => setConfirmation(null)} />;
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onBlur={(event) => {
        if (event.target instanceof HTMLInputElement) revalidateMembers();
      }}
      noValidate
      className="flex flex-col gap-6"
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Tipo de inscripción</CardTitle>
          <CardDescription>
            Puedes postular solo o con un equipo de hasta {MAX_MEMBERS} integrantes.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Controller
            control={control}
            name="registrationType"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(value) =>
                  changeRegistrationType(value as TeamRegistrationFormValues["registrationType"])
                }
                aria-label="Tipo de inscripción"
                className="grid gap-3 sm:grid-cols-2"
              >
                <TypeOption
                  value="INDIVIDUAL"
                  checked={field.value === "INDIVIDUAL"}
                  icon={<User aria-hidden />}
                  title="Individual"
                  description="Voy solo o aún no tengo equipo."
                />
                <TypeOption
                  value="TEAM"
                  checked={field.value === "TEAM"}
                  icon={<Users aria-hidden />}
                  title="En equipo"
                  description={`De 1 a ${MAX_MEMBERS} integrantes.`}
                />
              </RadioGroup>
            )}
          />

          {isTeam && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="teamName">Nombre del equipo</Label>
              <Input
                id="teamName"
                className="min-h-11"
                placeholder="Ej. Innovadores UNI"
                aria-invalid={!!errors.teamName}
                aria-describedby={errors.teamName ? "teamName-error" : undefined}
                {...register("teamName")}
              />
              <FieldError id="teamName-error" message={errors.teamName?.message} />
            </div>
          )}

          {isTeam && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="projectDescription">
                Descripción del proyecto <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <textarea
                id="projectDescription"
                rows={4}
                maxLength={PROJECT_DESCRIPTION_MAX}
                placeholder="Cuéntanos en pocas líneas qué problema quieren resolver y cómo."
                aria-invalid={!!errors.projectDescription}
                aria-describedby={
                  errors.projectDescription ? "projectDescription-error" : "projectDescription-hint"
                }
                className="min-h-24 w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30"
                {...register("projectDescription")}
              />
              <p id="projectDescription-hint" className="text-sm text-muted-foreground">
                Máximo {PROJECT_DESCRIPTION_MAX} caracteres.
              </p>
              <FieldError id="projectDescription-error" message={errors.projectDescription?.message} />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {isTeam ? `Integrantes (${fields.length} de ${MAX_MEMBERS})` : "Tus datos"}
          </CardTitle>
          <CardDescription>
            {isTeam
              ? "Al menos un integrante debe ser de la UNI: con correo @uni.pe o @uni.edu.pe, o con su código de alumno UNI."
              : "Si eres de la UNI, usa tu correo @uni.pe o @uni.edu.pe, o agrega tu código de alumno. Si eres externo, puedes inscribirte con cualquier correo."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {fields.map((member, index) => (
            <fieldset
              key={member.id}
              className={`flex flex-col gap-4 rounded-lg border p-4 transition-colors ${
                canChooseLeader && index === leaderIndex ? "border-brand-pink/60" : "border-border"
              }`}
            >
              <legend className="sr-only">
                {isTeam ? `Integrante ${index + 1}` : "Participante"}
              </legend>
              <div className="flex items-center justify-between gap-2">
                <span className="flex flex-wrap items-center gap-2">
                  <span aria-hidden className="text-sm font-semibold">
                    {isTeam ? `Integrante ${index + 1}` : "Participante"}
                  </span>
                  {canChooseLeader && index === leaderIndex && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-pink px-2 py-0.5 text-xs font-semibold text-brand-ink">
                      <Crown className="size-3" aria-hidden />
                      Líder
                    </span>
                  )}
                </span>
                {isTeam && fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-11"
                    onClick={() => removeMember(index)}
                    aria-label={`Quitar al integrante ${index + 1}`}
                  >
                    <Trash2 aria-hidden />
                    Quitar
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {memberFields.map((input) => {
                  const id = `members-${index}-${input.name}`;
                  const message = errors.members?.[index]?.[input.name]?.message;
                  return (
                    <div key={input.name} className="flex flex-col gap-2">
                      <Label htmlFor={id}>{input.label}</Label>
                      <Input
                        id={id}
                        className="min-h-11"
                        type={input.type}
                        autoComplete={input.autoComplete}
                        placeholder={input.placeholder}
                        maxLength={input.maxLength}
                        aria-invalid={!!message}
                        aria-describedby={message ? `${id}-error` : undefined}
                        {...register(`members.${index}.${input.name}`)}
                      />
                      <FieldError id={`${id}-error`} message={message} />
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {membersError && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertTitle>Revisa los integrantes</AlertTitle>
              <AlertDescription>{membersError}</AlertDescription>
            </Alert>
          )}

          {!isTeam && <MatchProfileFields control={control} />}

          {isTeam && (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 self-start px-4"
              onClick={() => append(emptyMember, { shouldFocus: true })}
              disabled={fields.length >= MAX_MEMBERS}
            >
              <Plus aria-hidden />
              {fields.length >= MAX_MEMBERS
                ? `Máximo ${MAX_MEMBERS} integrantes`
                : "Agregar integrante"}
            </Button>
          )}

          {canChooseLeader && (
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              <div>
                <h3 id="leader-title" className="text-sm font-semibold">
                  ¿Quién lidera el equipo?
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">Puedes cambiarlo antes de enviar.</p>
              </div>
              <Controller
                control={control}
                name="leaderIndex"
                render={({ field }) => (
                  <RadioGroup
                    ref={field.ref}
                    value={String(field.value ?? 0)}
                    onValueChange={(value) => field.onChange(Number(value))}
                    aria-labelledby="leader-title"
                    className="grid gap-2 sm:grid-cols-2"
                  >
                    {fields.map((member, index) => {
                      const name = members?.[index]?.fullName?.trim();
                      const checked = index === leaderIndex;
                      return (
                        <Label
                          key={member.id}
                          className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2 leading-snug transition-colors hover:bg-muted ${
                            checked ? "border-primary bg-muted" : "border-border"
                          }`}
                        >
                          <RadioGroupItem value={String(index)} />
                          <span className="min-w-0 break-words">{name || `Integrante ${index + 1}`}</span>
                        </Label>
                      );
                    })}
                  </RadioGroup>
                )}
              />
              <FieldError id="leader-error" message={errors.leaderIndex?.message} />
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col items-stretch gap-4">
          {serverError && (
            <Alert variant="destructive">
              <CircleAlert aria-hidden />
              <AlertTitle>No se pudo enviar</AlertTitle>
              <AlertDescription>
                <p>{serverError.message}</p>
                {serverError.details && serverError.details.length > 0 && (
                  <ul className="mt-1 list-disc pl-4">
                    {serverError.details.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                )}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Antes de enviar, revisa la{" "}
              {/* Se abre en otra pestaña para no perder lo escrito en el formulario. */}
              <Link
                href="/privacidad"
                target="_blank"
                className="text-brand-pink-3 underline underline-offset-4 hover:text-white"
              >
                política de privacidad
                <span className="sr-only"> (abre en una pestaña nueva)</span>
              </Link>
              .
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting}
              className="min-h-12 w-full shrink-0 bg-brand-pink px-6 text-base font-semibold text-brand-ink hover:bg-brand-pink-2 sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin" aria-hidden />
                  Enviando…
                </>
              ) : (
                "Enviar inscripción"
              )}
            </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  );
}

function TypeOption({
  value,
  checked,
  icon,
  title,
  description,
}: {
  value: TeamRegistrationFormValues["registrationType"];
  checked: boolean;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Label
      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 leading-normal transition-colors hover:bg-muted ${
        checked ? "border-primary bg-muted" : "border-border"
      }`}
    >
      <RadioGroupItem value={value} className="mt-0.5" />
      <span className="flex flex-col gap-1">
        <span className="flex items-center gap-2 font-semibold [&_svg]:size-4">
          {icon}
          {title}
        </span>
        <span className="text-sm font-normal text-muted-foreground">{description}</span>
      </span>
    </Label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}
