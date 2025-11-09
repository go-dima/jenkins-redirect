import { fetchJenkinsJobs } from "./jenkinsApi";
import { JENKINS_URL } from "../settings";

// Mock the settings module
jest.mock("../settings", () => ({
  JENKINS_URL: "https://jenkins.example.com",
}));

describe("jenkinsApi", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockReset();
  });

  describe("fetchJenkinsJobs", () => {
    it("should fetch Jenkins jobs successfully", async () => {
      const mockJobs = [
        { name: "job1", url: "https://jenkins.example.com/job/job1/" },
        { name: "job2", url: "https://jenkins.example.com/job/job2/" },
      ];
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ jobs: mockJobs }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(global.fetch).toHaveBeenCalledWith(
        "https://jenkins.example.com/api/json"
      );
      expect(result).toEqual({
        ok: true,
        statusCode: 200,
        jobs: mockJobs,
        error: null,
      });
    });

    it("should handle HTTP errors gracefully", async () => {
      const mockResponse = {
        ok: false,
        status: 404,
        json: jest.fn().mockResolvedValue({ message: "Not found" }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result).toEqual({
        ok: false,
        statusCode: 404,
        jobs: null,
        error: null,
      });
    });

    it("should handle server errors (500)", async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValue({ error: "Internal server error" }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result).toEqual({
        ok: false,
        statusCode: 500,
        jobs: null,
        error: null,
      });
    });

    it("should handle network errors", async () => {
      const networkError = new Error("Network connection failed");
      (global.fetch as jest.Mock).mockRejectedValue(networkError);

      const result = await fetchJenkinsJobs();

      expect(result).toEqual({
        ok: false,
        statusCode: 0,
        jobs: null,
        error: "Network connection failed",
      });
    });

    it("should handle JSON parsing errors", async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockRejectedValue(new Error("Invalid JSON")),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result).toEqual({
        ok: false,
        statusCode: 0,
        jobs: null,
        error: "Invalid JSON",
      });
    });

    it("should handle unknown errors", async () => {
      (global.fetch as jest.Mock).mockRejectedValue("Unknown error");

      const result = await fetchJenkinsJobs();

      expect(result).toEqual({
        ok: false,
        statusCode: 0,
        jobs: null,
        error: "An unknown error occurred",
      });
    });

    it("should return jobs as null when response is not ok", async () => {
      const mockResponse = {
        ok: false,
        status: 403,
        json: jest.fn().mockResolvedValue({ error: "Forbidden" }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result.jobs).toBeNull();
      expect(result.ok).toBe(false);
    });

    it("should return jobs data when response is ok", async () => {
      const mockJobs = [{ name: "test-job", url: "/job/test-job/" }];
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ jobs: mockJobs }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result.jobs).toEqual(mockJobs);
      expect(result.ok).toBe(true);
    });

    it("should handle empty jobs array", async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ jobs: [] }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result).toEqual({
        ok: true,
        statusCode: 200,
        jobs: [],
        error: null,
      });
    });

    it("should handle response without jobs property", async () => {
      const mockResponse = {
        ok: true,
        status: 200,
        json: jest.fn().mockResolvedValue({ views: [] }),
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);

      const result = await fetchJenkinsJobs();

      expect(result.jobs).toBeUndefined();
      expect(result.ok).toBe(true);
    });
  });
});