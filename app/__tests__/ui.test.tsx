import React from "react";
import { render, screen } from "@testing-library/react";
import Page from "../page";

describe("App shell", () => {
  it("renders the app title and key controls", () => {
    render(<Page />);
    expect(screen.getByText(/grid portrait studio/i)).toBeInTheDocument();
    // Main modes (must exist for parity)
    expect(screen.getByText(/grid studio/i)).toBeInTheDocument();
    expect(screen.getByText(/char lab/i)).toBeInTheDocument();
    expect(screen.getByText(/typo mask/i)).toBeInTheDocument();
  });
});
