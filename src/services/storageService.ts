import { supabase } from "./supabase";

const FOOD_SNAP_BUCKET = "food-snaps";

/**
 * Mengunggah foto Food Snap dari URI lokal ke Supabase Storage bucket `food-snaps`
 * di dalam folder `{userId}/...` agar sesuai policy RLS, lalu mengembalikan URL publiknya.
 */
export async function uploadFoodSnapImage(
  localUri: string,
  userId: string
): Promise<{ publicUrl: string | null; error?: string }> {
  try {
    const cleanUri = localUri.split("?")[0];
    const extensionMatch = cleanUri.match(/\.([a-zA-Z0-9]+)$/);
    const ext = (extensionMatch?.[1] || "jpg").toLowerCase();
    const contentType =
      ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

    const filePath = `${userId}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const response = await fetch(localUri);
    const arrayBuffer = await response.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from(FOOD_SNAP_BUCKET)
      .upload(filePath, arrayBuffer, {
        contentType,
        upsert: false,
      });

    if (uploadError) {
      console.error("Gagal mengunggah foto ke Supabase Storage:", uploadError.message);
      return { publicUrl: null, error: uploadError.message };
    }

    const { data } = supabase.storage
      .from(FOOD_SNAP_BUCKET)
      .getPublicUrl(filePath);

    return { publicUrl: data.publicUrl };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gagal memproses file foto.";
    console.error("Upload Food Snap error:", message);
    return { publicUrl: null, error: message };
  }
}
