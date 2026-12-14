import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import * as z from "zod";
import AppButton from "../components/AppButton";
import AppScreen from "../components/AppScreen";
import AppTextInput from "../components/AppTextInput";
import { colors, sizes } from "../constants/colors";
import { useAuth } from "../context/AuthContext";
import { registerSchema } from "../utils/validation";

export default function RegisterScreen() {
  const { register, login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [registerError, setRegisterError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (loading) return;
    setRegisterError("");

    const result = registerSchema.safeParse({
      name,
      email: email.trim(),
      password,
      confirmPassword,
    });
    if (result.success === false) {
      setFieldErrors(z.flattenError(result.error).fieldErrors);
      return;
    }
    setFieldErrors({});

    setLoading(true);
    try {
      await register(result.data.name, result.data.email, result.data.password);
      // Log in right away so the user doesn't have to type everything again
      await login(result.data.email, result.data.password);
      Alert.alert("Account created", "Welcome to HangoutPitch!");
      if (router.canDismiss()) router.dismissAll();
      router.replace("/(tabs)");
    } catch (err) {
      setRegisterError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function goToLogin() {
    router.replace("/login");
  }

  return (
    <AppScreen centered>
      <Text style={styles.title}>Create an account</Text>
      <Text style={styles.subtitle}>Join your group and start planning outings.</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Name</Text>
        <AppTextInput
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          autoCapitalize="words"
          autoComplete="name"
        />
        {fieldErrors.name && <Text style={styles.error}>{fieldErrors.name[0]}</Text>}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <AppTextInput
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        {fieldErrors.email && <Text style={styles.error}>{fieldErrors.email[0]}</Text>}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Password</Text>
        <AppTextInput
          value={password}
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
        />
        {fieldErrors.password && <Text style={styles.error}>{fieldErrors.password[0]}</Text>}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Confirm password</Text>
        <AppTextInput
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Type the password again"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
        />
        {fieldErrors.confirmPassword && (
          <Text style={styles.error}>{fieldErrors.confirmPassword[0]}</Text>
        )}
      </View>

      {registerError !== "" && <Text style={styles.formError}>{registerError}</Text>}

      {loading && <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />}

      <AppButton text="Register" onPress={handleRegister} style={styles.button} disabled={loading} />

      <Pressable onPress={goToLogin} style={styles.link}>
        <Text style={styles.linkText}>Already have an account? Log in</Text>
      </Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: sizes.heading,
    fontWeight: "bold",
    color: colors.text,
  },
  subtitle: {
    fontSize: sizes.body,
    color: colors.muted,
    marginTop: 4,
    marginBottom: 24,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: sizes.label,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 6,
  },
  error: {
    color: colors.error,
    fontSize: 14,
    marginTop: 4,
  },
  formError: {
    color: colors.error,
    fontSize: sizes.body,
    textAlign: "center",
    marginBottom: 12,
  },
  loader: {
    marginBottom: 12,
  },
  button: {
    marginTop: 8,
  },
  link: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
  },
  linkText: {
    fontSize: sizes.body,
    color: colors.primary,
    fontWeight: "600",
  },
});
