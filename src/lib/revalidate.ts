import { revalidatePath } from "next/cache";

export function revalidateClinic() {
  revalidatePath("/", "layout");
}
