"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Locale = "en" | "es" | "fr" | "de" | "ja" | "zh";

interface Translations {
  [key: string]: string | Translations;
}

const translations: Record<Locale, Translations> = {
  en: {
    common: {
      loading: "Loading...",
      error: "An error occurred",
      success: "Success",
      cancel: "Cancel",
      save: "Save",
      delete: "Delete",
      edit: "Edit",
      close: "Close",
      back: "Back",
      next: "Next",
      submit: "Submit",
      continue: "Continue",
    },
    auth: {
      login: "Sign In",
      logout: "Sign Out",
      register: "Create Account",
      email: "Email",
      password: "Password",
      confirmPassword: "Confirm Password",
      forgotPassword: "Forgot Password?",
      rememberMe: "Remember me",
      signInToAccount: "Sign in to access your Keyvera account",
      createAccount: "Create your Keyvera account",
      accountAccess: "Account access",
      accountCreation: "Account creation",
    },
    tenant: {
      enterDomain: "Enter Your Organization",
      domainPlaceholder: "example.com",
      domainDescription: "Please enter your organization domain to continue",
      domainHelp: "Enter your organization's domain (e.g., company.com)",
      switchOrganization: "Switch Organization",
      invalidDomain: "Invalid tenant domain",
      tenantNotFound: "Tenant not found for the provided domain",
      tenantInactive: "Tenant account is not active",
      domainRequired: "Domain is required",
    },
    account: {
      title: "Account Settings",
      profile: "Profile",
      security: "Security",
      devices: "Active Devices",
      sessions: "Active Sessions",
      password: "Password",
      changePassword: "Change Password",
      currentPassword: "Current Password",
      newPassword: "New Password",
      confirmNewPassword: "Confirm New Password",
      twoFactor: "Two-Factor Authentication",
      loginMethods: "Login Methods",
      deviceName: "Device Name",
      lastActive: "Last Active",
      location: "Location",
      revoke: "Revoke",
      revokeAll: "Revoke All Other Sessions",
      noDevices: "No active devices",
      noSessions: "No active sessions",
    },
    theme: {
      light: "Light",
      dark: "Dark",
      system: "System",
    },
    errors: {
      required: "This field is required",
      invalidEmail: "Invalid email address",
      passwordTooShort: "Password must be at least 8 characters",
      passwordsDoNotMatch: "Passwords do not match",
      invalidCredentials: "Invalid email or password",
      sessionExpired: "Your session has expired",
      networkError: "Network error. Please try again.",
    },
  },
  es: {
    common: {
      loading: "Cargando...",
      error: "Ocurrió un error",
      success: "Éxito",
      cancel: "Cancelar",
      save: "Guardar",
      delete: "Eliminar",
      edit: "Editar",
      close: "Cerrar",
      back: "Atrás",
      next: "Siguiente",
      submit: "Enviar",
      continue: "Continuar",
    },
    auth: {
      login: "Iniciar Sesión",
      logout: "Cerrar Sesión",
      register: "Crear Cuenta",
      email: "Correo Electrónico",
      password: "Contraseña",
      confirmPassword: "Confirmar Contraseña",
      forgotPassword: "¿Olvidaste tu contraseña?",
      rememberMe: "Recordarme",
      signInToAccount: "Inicia sesión para acceder a tu cuenta de Keyvera",
      createAccount: "Crea tu cuenta de Keyvera",
      accountAccess: "Acceso a la cuenta",
      accountCreation: "Creación de cuenta",
    },
    tenant: {
      enterDomain: "Ingrese Su Organización",
      domainPlaceholder: "ejemplo.com",
      domainDescription: "Por favor ingrese el dominio de su organización para continuar",
      domainHelp: "Ingrese el dominio de su organización (ej., empresa.com)",
      switchOrganization: "Cambiar Organización",
      invalidDomain: "Dominio de organización inválido",
      tenantNotFound: "No se encontró organización para el dominio proporcionado",
      tenantInactive: "La cuenta de la organización no está activa",
      domainRequired: "El dominio es obligatorio",
    },
    account: {
      title: "Configuración de Cuenta",
      profile: "Perfil",
      security: "Seguridad",
      devices: "Dispositivos Activos",
      sessions: "Sesiones Activas",
      password: "Contraseña",
      changePassword: "Cambiar Contraseña",
      currentPassword: "Contraseña Actual",
      newPassword: "Nueva Contraseña",
      confirmNewPassword: "Confirmar Nueva Contraseña",
      twoFactor: "Autenticación de Dos Factores",
      loginMethods: "Métodos de Inicio de Sesión",
      deviceName: "Nombre del Dispositivo",
      lastActive: "Última Actividad",
      location: "Ubicación",
      revoke: "Revocar",
      revokeAll: "Revocar Todas las Otras Sesiones",
      noDevices: "No hay dispositivos activos",
      noSessions: "No hay sesiones activas",
    },
    theme: {
      light: "Claro",
      dark: "Oscuro",
      system: "Sistema",
    },
    errors: {
      required: "Este campo es obligatorio",
      invalidEmail: "Dirección de correo electrónico inválida",
      passwordTooShort: "La contraseña debe tener al menos 8 caracteres",
      passwordsDoNotMatch: "Las contraseñas no coinciden",
      invalidCredentials: "Correo electrónico o contraseña inválidos",
      sessionExpired: "Tu sesión ha expirado",
      networkError: "Error de red. Por favor, inténtalo de nuevo.",
    },
  },
  fr: {
    common: {
      loading: "Chargement...",
      error: "Une erreur s'est produite",
      success: "Succès",
      cancel: "Annuler",
      save: "Enregistrer",
      delete: "Supprimer",
      edit: "Modifier",
      close: "Fermer",
      back: "Retour",
      next: "Suivant",
      submit: "Soumettre",
      continue: "Continuer",
    },
    auth: {
      login: "Se connecter",
      logout: "Se déconnecter",
      register: "Créer un compte",
      email: "E-mail",
      password: "Mot de passe",
      confirmPassword: "Confirmer le mot de passe",
      forgotPassword: "Mot de passe oublié?",
      rememberMe: "Se souvenir de moi",
      signInToAccount: "Connectez-vous pour accéder à votre compte Keyvera",
      createAccount: "Créez votre compte Keyvera",
      accountAccess: "Accès au compte",
      accountCreation: "Création de compte",
    },
    tenant: {
      enterDomain: "Entrez Votre Organisation",
      domainPlaceholder: "exemple.com",
      domainDescription: "Veuillez entrer le domaine de votre organisation pour continuer",
      domainHelp: "Entrez le domaine de votre organisation (ex., entreprise.com)",
      switchOrganization: "Changer d'Organisation",
      invalidDomain: "Domaine d'organisation invalide",
      tenantNotFound: "Organisation introuvable pour le domaine fourni",
      tenantInactive: "Le compte de l'organisation n'est pas actif",
      domainRequired: "Le domaine est requis",
    },
    account: {
      title: "Paramètres du compte",
      profile: "Profil",
      security: "Sécurité",
      devices: "Appareils actifs",
      sessions: "Sessions actives",
      password: "Mot de passe",
      changePassword: "Changer le mot de passe",
      currentPassword: "Mot de passe actuel",
      newPassword: "Nouveau mot de passe",
      confirmNewPassword: "Confirmer le nouveau mot de passe",
      twoFactor: "Authentification à deux facteurs",
      loginMethods: "Méthodes de connexion",
      deviceName: "Nom de l'appareil",
      lastActive: "Dernière activité",
      location: "Emplacement",
      revoke: "Révoquer",
      revokeAll: "Révoquer toutes les autres sessions",
      noDevices: "Aucun appareil actif",
      noSessions: "Aucune session active",
    },
    theme: {
      light: "Clair",
      dark: "Sombre",
      system: "Système",
    },
    errors: {
      required: "Ce champ est obligatoire",
      invalidEmail: "Adresse e-mail invalide",
      passwordTooShort: "Le mot de passe doit contenir au moins 8 caractères",
      passwordsDoNotMatch: "Les mots de passe ne correspondent pas",
      invalidCredentials: "E-mail ou mot de passe invalide",
      sessionExpired: "Votre session a expiré",
      networkError: "Erreur réseau. Veuillez réessayer.",
    },
  },
  de: {
    common: {
      loading: "Laden...",
      error: "Ein Fehler ist aufgetreten",
      success: "Erfolg",
      cancel: "Abbrechen",
      save: "Speichern",
      delete: "Löschen",
      edit: "Bearbeiten",
      close: "Schließen",
      back: "Zurück",
      next: "Weiter",
      submit: "Absenden",
      continue: "Fortfahren",
    },
    auth: {
      login: "Anmelden",
      logout: "Abmelden",
      register: "Konto erstellen",
      email: "E-Mail",
      password: "Passwort",
      confirmPassword: "Passwort bestätigen",
      forgotPassword: "Passwort vergessen?",
      rememberMe: "Angemeldet bleiben",
      signInToAccount: "Melden Sie sich an, um auf Ihr Keyvera-Konto zuzugreifen",
      createAccount: "Erstellen Sie Ihr Keyvera-Konto",
      accountAccess: "Kontozugriff",
      accountCreation: "Kontoerstellung",
    },
    tenant: {
      enterDomain: "Geben Sie Ihre Organisation ein",
      domainPlaceholder: "beispiel.com",
      domainDescription: "Bitte geben Sie die Domain Ihrer Organisation ein, um fortzufahren",
      domainHelp: "Geben Sie die Domain Ihrer Organisation ein (z.B., unternehmen.com)",
      switchOrganization: "Organisation wechseln",
      invalidDomain: "Ungültige Organisationsdomain",
      tenantNotFound: "Organisation für die angegebene Domain nicht gefunden",
      tenantInactive: "Das Organisationskonto ist nicht aktiv",
      domainRequired: "Domain ist erforderlich",
    },
    account: {
      title: "Kontoeinstellungen",
      profile: "Profil",
      security: "Sicherheit",
      devices: "Aktive Geräte",
      sessions: "Aktive Sitzungen",
      password: "Passwort",
      changePassword: "Passwort ändern",
      currentPassword: "Aktuelles Passwort",
      newPassword: "Neues Passwort",
      confirmNewPassword: "Neues Passwort bestätigen",
      twoFactor: "Zwei-Faktor-Authentifizierung",
      loginMethods: "Anmeldemethoden",
      deviceName: "Gerätename",
      lastActive: "Zuletzt aktiv",
      location: "Standort",
      revoke: "Widerrufen",
      revokeAll: "Alle anderen Sitzungen widerrufen",
      noDevices: "Keine aktiven Geräte",
      noSessions: "Keine aktiven Sitzungen",
    },
    theme: {
      light: "Hell",
      dark: "Dunkel",
      system: "System",
    },
    errors: {
      required: "Dieses Feld ist erforderlich",
      invalidEmail: "Ungültige E-Mail-Adresse",
      passwordTooShort: "Das Passwort muss mindestens 8 Zeichen lang sein",
      passwordsDoNotMatch: "Die Passwörter stimmen nicht überein",
      invalidCredentials: "Ungültige E-Mail oder Passwort",
      sessionExpired: "Ihre Sitzung ist abgelaufen",
      networkError: "Netzwerkfehler. Bitte versuchen Sie es erneut.",
    },
  },
  ja: {
    common: {
      loading: "読み込み中...",
      error: "エラーが発生しました",
      success: "成功",
      cancel: "キャンセル",
      save: "保存",
      delete: "削除",
      edit: "編集",
      close: "閉じる",
      back: "戻る",
      next: "次へ",
      submit: "送信",
      continue: "続ける",
    },
    auth: {
      login: "サインイン",
      logout: "サインアウト",
      register: "アカウント作成",
      email: "メールアドレス",
      password: "パスワード",
      confirmPassword: "パスワード確認",
      forgotPassword: "パスワードをお忘れですか？",
      rememberMe: "ログイン状態を保持",
      signInToAccount: "Keyveraアカウントにサインイン",
      createAccount: "Keyveraアカウントを作成",
      accountAccess: "アカウントアクセス",
      accountCreation: "アカウント作成",
    },
    tenant: {
      enterDomain: "組織を入力",
      domainPlaceholder: "example.com",
      domainDescription: "続行するには組織のドメインを入力してください",
      domainHelp: "組織のドメインを入力してください（例：company.com）",
      switchOrganization: "組織を切り替え",
      invalidDomain: "無効な組織ドメイン",
      tenantNotFound: "提供されたドメインの組織が見つかりません",
      tenantInactive: "組織アカウントがアクティブではありません",
      domainRequired: "ドメインは必須です",
    },
    account: {
      title: "アカウント設定",
      profile: "プロフィール",
      security: "セキュリティ",
      devices: "アクティブなデバイス",
      sessions: "アクティブなセッション",
      password: "パスワード",
      changePassword: "パスワードを変更",
      currentPassword: "現在のパスワード",
      newPassword: "新しいパスワード",
      confirmNewPassword: "新しいパスワード確認",
      twoFactor: "二要素認証",
      loginMethods: "ログイン方法",
      deviceName: "デバイス名",
      lastActive: "最終アクティブ",
      location: "場所",
      revoke: "取り消す",
      revokeAll: "他のすべてのセッションを取り消す",
      noDevices: "アクティブなデバイスがありません",
      noSessions: "アクティブなセッションがありません",
    },
    theme: {
      light: "ライト",
      dark: "ダーク",
      system: "システム",
    },
    errors: {
      required: "このフィールドは必須です",
      invalidEmail: "無効なメールアドレス",
      passwordTooShort: "パスワードは8文字以上である必要があります",
      passwordsDoNotMatch: "パスワードが一致しません",
      invalidCredentials: "無効なメールアドレスまたはパスワード",
      sessionExpired: "セッションが期限切れです",
      networkError: "ネットワークエラー。もう一度お試しください。",
    },
  },
  zh: {
    common: {
      loading: "加载中...",
      error: "发生错误",
      success: "成功",
      cancel: "取消",
      save: "保存",
      delete: "删除",
      edit: "编辑",
      close: "关闭",
      back: "返回",
      next: "下一步",
      submit: "提交",
      continue: "继续",
    },
    auth: {
      login: "登录",
      logout: "登出",
      register: "创建账户",
      email: "电子邮件",
      password: "密码",
      confirmPassword: "确认密码",
      forgotPassword: "忘记密码？",
      rememberMe: "记住我",
      signInToAccount: "登录以访问您的Keyvera账户",
      createAccount: "创建您的Keyvera账户",
      accountAccess: "账户访问",
      accountCreation: "账户创建",
    },
    tenant: {
      enterDomain: "输入您的组织",
      domainPlaceholder: "example.com",
      domainDescription: "请输入您的组织域名以继续",
      domainHelp: "请输入您的组织域名（例如：company.com）",
      switchOrganization: "切换组织",
      invalidDomain: "无效的组织域名",
      tenantNotFound: "未找到提供的域名对应的组织",
      tenantInactive: "组织账户未激活",
      domainRequired: "域名为必填项",
    },
    account: {
      title: "账户设置",
      profile: "个人资料",
      security: "安全",
      devices: "活动设备",
      sessions: "活动会话",
      password: "密码",
      changePassword: "更改密码",
      currentPassword: "当前密码",
      newPassword: "新密码",
      confirmNewPassword: "确认新密码",
      twoFactor: "双因素认证",
      loginMethods: "登录方式",
      deviceName: "设备名称",
      lastActive: "最后活动",
      location: "位置",
      revoke: "撤销",
      revokeAll: "撤销所有其他会话",
      noDevices: "没有活动设备",
      noSessions: "没有活动会话",
    },
    theme: {
      light: "浅色",
      dark: "深色",
      system: "系统",
    },
    errors: {
      required: "此字段为必填项",
      invalidEmail: "无效的电子邮件地址",
      passwordTooShort: "密码必须至少8个字符",
      passwordsDoNotMatch: "密码不匹配",
      invalidCredentials: "无效的电子邮件或密码",
      sessionExpired: "您的会话已过期",
      networkError: "网络错误。请重试。",
    },
  },
};

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

import { getCookie, setCookie } from "@/lib/utils/cookies";

function getNestedValue(obj: Translations, path: string): string {
  const keys = path.split(".");
  let value: string | Translations = obj;
  for (const key of keys) {
    if (value && typeof value === "object" && key in value) {
      value = value[key] as string | Translations;
    } else {
      return path; // Return key if not found
    }
  }
  return typeof value === "string" ? value : path;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    setMounted(true);
    const savedLocale = (getCookie("locale") as Locale) || "en";
    setLocaleState(savedLocale);
  }, []);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    if (mounted) {
      setCookie("locale", newLocale);
    }
  };

  const t = (key: string): string => {
    const localeTranslations = translations[locale];
    return getNestedValue(localeTranslations, key);
  };

  // Always provide context, even during SSR
  // Use default locale during SSR, will update on client mount
  const contextValue = {
    locale: mounted ? locale : "en",
    setLocale,
    t,
  };

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}
