import SearchBar from "@/components/SearchBar";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="text-center mb-8">
        <h1 className="text-5xl font-bold tracking-tight mb-2">GitWay</h1>
        <p className="text-[#666] text-sm">
          Visualize GitHub branch history as a subway map
        </p>
      </div>
      <SearchBar />
    </main>
  );
}
