// src/app/component/Home/HeroSection.tsx

// ... (previous imports and code)

export default function HeroSection() {
  return (
    <section
      className="w-full bg-cover bg-center bg-no-repeat py-16 px-4 md:px-16 flex flex-col md:flex-row items-center justify-between gap-10"
      style={{ backgroundImage: "url('/bg-hero.jpg')" }}
    >
      <div className="md:w-1/2 text-left text-text">
        <h1 className="h1">Survey software<br />built for all</h1>
        <p className="p1">Ask, analyze, act. Turn opinions into data driven decisions</p>
        <button className="b1  px-6 py-3 border-2 border-secondary mb-6 ">
          REQUEST A DEMO →
        </button>
        {/* MODIFIED CODE FOR THE FEATURE PARAGRAPHS BELOW */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-start gap-2 text-sm md:text-base">
          <p className="flex items-center gap-2 p2 text-text whitespace-nowrap"><span className="text-primary">🗓</span> 7 days free enterprise trial</p>
          <p className="flex items-center gap-2 p2 text-text whitespace-nowrap"><span className="text-primary">⏱</span> Set up in minutes</p>
          <p className="flex items-center gap-2 p2 text-text whitespace-nowrap"><span className="text-primary">💳</span> No credit card required</p>
        </div>
        {/* END MODIFIED CODE */}
      </div>

      <div className="md:w-1/3 bg-background p-6 rounded-lg shadow-md border border-gray-300">
        <h3 className="h3 mb-4 text-secondary">Create your free online survey now.</h3>
        <form className="space-y-4">
          <input
            type="email"
            placeholder="Email *"
            className="w-full p-3 bg-input-bg border border-gray-300 rounded-md text-text placeholder-gray-500"
          />
          <input
            type="password"
            placeholder="Password *"
            className="w-full p-3 bg-input-bg border border-gray-300 rounded-md text-text placeholder-gray-500"
          />
          <div className="flex gap-2">
            <select
              className="p-3 border border-gray-300 bg-input-bg rounded-md appearance-none bg-[url('data:image/svg+xml,%3Csvg_xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27_viewBox%3D%270_0_20_20%27%3E%3Cpath_fill%3D%27%23333%27_d%3D%27M9.293_12.95l.707.707L15_8.707l-1.414-1.414L10_11.586l-3.586-3.586L5_8.707z%27%2F%3E%3C%2Fsvg%3E')] bg-no-repeat bg-[right_0.7em_top_50%] bg-[length:0.8em_auto]"
            >
              <option value="+91">+91</option>
              <option value="+1">+1</option>
            </select>
            <input
              type="tel"
              placeholder="Phone Number *"
              className="flex-1 p-3 border border-gray-300 bg-input-bg rounded-md text-text placeholder-gray-500"
            />
          </div>
          <label className="flex items-center gap-2 text-text text-sm leading-tight">
            <input type="checkbox" className="accent-primary w-5 h-5 flex-shrink-0" />
            <span>
              I agree to the <a href="#" className="underline text-primary hover:text-secondary transition-colors">Terms of Service</a> and <a href="#" className="underline text-primary hover:text-secondary transition-colors">Privacy Policy</a>
            </span>
          </label>
          <button
            type="submit"
            className="b1 w-full"
          >
            SIGN UP FOR FREE
          </button>
          <p className="p2 text-center text-text">or sign in using</p>
          <div className="flex justify-center gap-4">
            <button className="social-icon google w-10 h-10 rounded-full border border-gray-300 bg-background text-lg flex justify-center items-center hover:bg-secondary hover:text-primary transition-colors">G</button>
            <button className="social-icon linkedin w-10 h-10 rounded-full border border-gray-300 bg-background text-lg flex justify-center items-center hover:bg-secondary hover:text-primary transition-colors">in</button>
          </div>
        </form>
      </div>
    </section>
  );
}