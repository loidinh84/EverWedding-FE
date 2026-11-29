function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center text-[#231F1C]">
      <span className="rounded-full border border-[#EAE3DB] bg-white px-4 py-1.5 text-xs font-semibold tracking-wider text-[#5239D8] uppercase">
        EverWedding Platform
      </span>
      <h1 className="font-display mt-5 text-4xl font-medium tracking-tight sm:text-5xl">
        Ever<span className="italic text-[#C5A059]">Wedding</span> Frontend
      </h1>
      <p className="mt-3 max-w-md text-sm text-stone-500">
        Dự án đã được khởi tạo thành công. Tạo nhánh feature theo mã Jira từ nhánh develop để bắt đầu phát triển.
      </p>
    </main>
  );
}

export default App;
