import { fetchJson, loadJenkinsJobs } from "./utils";
import { state } from "./shared.state";
import { JENKINS_URL } from "./settings";

// Mock the settings and state modules
jest.mock("./settings", () => ({
  JENKINS_URL: "https://jenkins.example.com",
}));

jest.mock("./shared.state", () => ({
  state: {
    setJenkinsReachable: jest.fn(),
  },
}));

describe("utils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockReset();
  });

  describe("fetchJson", () => {
    it("should fetch and parse JSON successfully", async () => {
      const mockData = { name: "test-job", lastBuild: { number: 123 } };
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue(mockData),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJson("https://jenkins.example.com/job/test-job");

      expect(global.fetch).toHaveBeenCalledWith(
        "https://jenkins.example.com/job/test-job/api/json"
      );
      expect(result).toEqual(mockData);
    });

    it("should handle URL objects", async () => {
      const mockData = { builds: [{ number: 1 }, { number: 2 }] };
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue(mockData),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const url = new URL("https://jenkins.example.com/job/test-job");
      const result = await fetchJson(url);

      expect(global.fetch).toHaveBeenCalledWith(
        "https://jenkins.example.com/job/test-job/api/json"
      );
      expect(result).toEqual(mockData);
    });

    it("should return null when response is not ok", async () => {
      const mockResponse = {
        ok: false,
        status: 404,
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJson("https://jenkins.example.com/job/nonexistent");

      expect(result).toBeNull();
      expect(console.warn).toHaveBeenCalledWith("Fetch error", 404);
    });

    it("should return null when fetch throws an error", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("Network error"));

      const result = await fetchJson("https://jenkins.example.com/job/test-job");

      expect(result).toBeNull();
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching json",
        new Error("Network error")
      );
    });

    it("should return null when JSON parsing fails", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockRejectedValue(new Error("Invalid JSON")),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJson("https://jenkins.example.com/job/test-job");

      expect(result).toBeNull();
      expect(console.error).toHaveBeenCalledWith(
        "Error fetching json",
        new Error("Invalid JSON")
      );
    });
  });

  describe("loadJenkinsJobs", () => {
    it("should load Jenkins jobs successfully", async () => {
      const mockJobs = [
        { name: "job1", url: "https://jenkins.example.com/job/job1/" },
        { name: "job2", url: "https://jenkins.example.com/job/job2/" },
      ];
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ jobs: mockJobs }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await loadJenkinsJobs();

      expect(global.fetch).toHaveBeenCalledWith(
        "https://jenkins.example.com/api/json"
      );
      expect(state.setJenkinsReachable).toHaveBeenCalledWith(true);
      expect(result).toEqual({ jobs: mockJobs });
    });

    it("should handle unreachable Jenkins server (HTTP error)", async () => {
      const mockResponse = {
        ok: false,
        status: 503,
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await loadJenkinsJobs();

      expect(state.setJenkinsReachable).toHaveBeenCalledWith(false);
      expect(result).toEqual({ jobs: undefined });
      expect(console.warn).toHaveBeenCalledWith("Jenkins Unreachable", 503);
    });

    it("should handle network errors", async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error("Connection refused"));

      const result = await loadJenkinsJobs();

      expect(result).toEqual({ jobs: undefined });
      expect(console.warn).toHaveBeenCalledWith("Jenkins Unreachable");
    });

    it("should handle JSON parsing errors", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockRejectedValue(new Error("Invalid JSON")),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await loadJenkinsJobs();

      expect(state.setJenkinsReachable).toHaveBeenCalledWith(true);
      expect(result).toEqual({ jobs: undefined });
      expect(console.warn).toHaveBeenCalledWith("Jenkins Unreachable");
    });

    it("should set Jenkins reachable status correctly", async () => {
      const mockResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ jobs: [] }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      await loadJenkinsJobs();

      expect(state.setJenkinsReachable).toHaveBeenCalledWith(true);

      // Test unreachable case
      jest.clearAllMocks();
      const failResponse = { ok: false, status: 500 };
      (global.fetch as jest.Mock).mockResolvedValue(failResponse);

      await loadJenkinsJobs();

      expect(state.setJenkinsReachable).toHaveBeenCalledWith(false);
    });
  });
});