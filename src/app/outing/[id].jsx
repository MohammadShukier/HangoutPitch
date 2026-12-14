import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import AppButton from "../../components/AppButton";
import AppScreen from "../../components/AppScreen";
import ResponseSelector from "../../components/ResponseSelector";
import StatusBadge from "../../components/StatusBadge";
import { colors, sizes } from "../../constants/colors";
import { responseOptions, typeIcons } from "../../constants/outingOptions";
import { useAuth } from "../../context/AuthContext";
import { useOutings } from "../../context/OutingsContext";

export default function OutingDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { user } = useAuth();
  const { outings, isLoaded, error, deleteOuting, setMyResponse } = useOutings();
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [responseError, setResponseError] = useState("");

  const outing = outings.find((o) => o.id === Number(id));

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  }

  function handleEdit() {
    router.push({ pathname: "/outing/form", params: { id: outing.id } });
  }

  function handleDelete() {
    Alert.alert("Delete outing", `Delete "${outing.title}"? This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: confirmDelete },
    ]);
  }

  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteOuting(outing.id);
      goBack();
    } catch (err) {
      Alert.alert("Could not delete", err.message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleResponseChange(response) {
    if (loading) return;
    setLoading(true);
    setResponseError("");
    try {
      await setMyResponse(outing.id, response);
    } catch (err) {
      setResponseError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function getResponseLabel(value) {
    return responseOptions.find((option) => option.value === value).label;
  }

  if (!user) return <Redirect href="/login" />;

  if (!isLoaded) {
    return (
      <AppScreen centered>
        <ActivityIndicator size="large" color={colors.primary} />
      </AppScreen>
    );
  }

  if (!outing) {
    return (
      <AppScreen centered>
        <Text style={styles.notFoundTitle}>Outing not found</Text>
        <Text style={styles.notFoundText}>It may have been deleted.</Text>
        <AppButton text="Back" onPress={goBack} />
      </AppScreen>
    );
  }

  const myResponse = outing.responses.find((r) => r.user.id === user.id)?.response;
  const cost = outing.estimatedCost === 0 ? "Free" : `$${outing.estimatedCost}`;
  const isCreator = outing.createdBy.id === user.id;

  return (
    <AppScreen>
      {error !== "" && <Text style={styles.error}>{error}</Text>}

      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Ionicons name={typeIcons[outing.type]} size={26} color={colors.primary} />
          <Text style={styles.title}>{outing.title}</Text>
        </View>
        <StatusBadge status={outing.status} />

        <View style={styles.infoRow}>
          <Ionicons name="pricetag-outline" size={18} color={colors.muted} />
          <Text style={styles.info}>{outing.type}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={18} color={colors.muted} />
          <Text style={styles.info}>{outing.date.slice(0, 10)}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={18} color={colors.muted} />
          <Text style={styles.info}>{outing.location}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="cash-outline" size={18} color={colors.muted} />
          <Text style={styles.info}>{cost}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={18} color={colors.muted} />
          <Text style={styles.info}>Created by {isCreator ? "you" : outing.createdBy.name}</Text>
        </View>

        {outing.notes !== "" && <Text style={styles.notes}>{outing.notes}</Text>}
      </View>

      <Text style={styles.sectionTitle}>Your answer</Text>
      <ResponseSelector value={myResponse} onChange={handleResponseChange} />
      {loading && <ActivityIndicator style={styles.responseLoading} color={colors.primary} />}
      {responseError !== "" && <Text style={styles.responseError}>{responseError}</Text>}

      <Text style={styles.sectionTitle}>Who&apos;s coming</Text>
      <View style={styles.countsRow}>
        {responseOptions.map((option) => (
          <View key={option.value} style={styles.countBox}>
            <Text style={styles.countNumber}>
              {outing.responses.filter((r) => r.response === option.value).length}
            </Text>
            <Text style={styles.countLabel}>{option.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        {outing.responses.length === 0 && <Text style={styles.info}>No answers yet.</Text>}
        {outing.responses.map((r) => (
          <View key={r.id} style={styles.friendRow}>
            <Text style={styles.friendName}>{r.user.id === user.id ? "You" : r.user.name}</Text>
            <Text style={styles.friendResponse}>{getResponseLabel(r.response)}</Text>
          </View>
        ))}
      </View>

      {isCreator ? (
        <>
          <AppButton text="Edit" variant="secondary" onPress={handleEdit} style={styles.button} disabled={deleting} />
          <AppButton text="Delete" variant="danger" onPress={handleDelete} style={styles.button} disabled={deleting} />
          {deleting && <ActivityIndicator size="large" color={colors.primary} style={styles.deleteLoading} />}
        </>
      ) : (
        <Text style={styles.ownerNote}>Only {outing.createdBy.name} can edit or delete this outing.</Text>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.error,
    fontSize: sizes.body,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: sizes.cardRadius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: "bold",
    color: colors.text,
    marginLeft: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  info: {
    flex: 1,
    fontSize: sizes.body,
    color: colors.text,
    marginLeft: 8,
  },
  notes: {
    fontSize: sizes.body,
    color: colors.muted,
    marginTop: 14,
  },
  responseLoading: {
    marginTop: 10,
  },
  responseError: {
    color: colors.error,
    fontSize: sizes.body,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.text,
    marginTop: 16,
    marginBottom: 10,
  },
  countsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  countBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: sizes.radius,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
  },
  countNumber: {
    fontSize: 22,
    fontWeight: "bold",
    color: colors.primary,
  },
  countLabel: {
    fontSize: 14,
    color: colors.muted,
  },
  friendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  friendName: {
    fontSize: sizes.body,
    color: colors.text,
  },
  friendResponse: {
    fontSize: sizes.body,
    color: colors.muted,
  },
  button: {
    marginTop: 12,
  },
  deleteLoading: {
    marginTop: 12,
  },
  ownerNote: {
    fontSize: sizes.body,
    color: colors.muted,
    textAlign: "center",
    marginTop: 16,
  },
  notFoundTitle: {
    fontSize: sizes.heading,
    fontWeight: "bold",
    color: colors.text,
    textAlign: "center",
  },
  notFoundText: {
    fontSize: sizes.body,
    color: colors.muted,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },
});
