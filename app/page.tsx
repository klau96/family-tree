import { FamilyTreeCanvas } from "@/components/family-tree-canvas";

import { SearchHeader } from "@/components/search-header";

export default function Home() {
  return (
    // React Flow fills its parent, so the parent needs an explicit height.
    <main className="flex flex-col gap-y-2 items-center justify-center h-dvh w-full">
      <SearchHeader/>
      <FamilyTreeCanvas />
    </main>
  );
}
