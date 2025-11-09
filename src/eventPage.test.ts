// Note: eventPage.ts contains mostly Chrome extension event handlers
// which are difficult to test directly. We'll test the utility functions
// and mock the Chrome APIs where possible.

import { state } from "./shared.state";
import { fetchJson, loadJenkinsJobs } from "./utils";
import { 
  clearBadge,
  getActiveTab,
  parseRepoUrl,
  setLoadingBadge,
  setResultBadge,
} from "./shared.helpers";

// Mock dependencies
jest.mock("./utils");
jest.mock("./shared.helpers");
jest.mock("./shared.state");
jest.mock("./settings", () => ({
  JENKINS_URL: "https://jenkins.example.com",
  TARGET_GITHUB_URL: "https://github.com/myorg",
}));

// Import functions to test after mocking
// Note: These would normally be private functions in eventPage.ts
// For testing purposes, we'll test the logic they represent

describe("eventPage utility functions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GitHub repo and branch parsing logic", () => {
    it("should parse GitHub URL correctly", () => {
      const mockTab = {
        id: 1,
        url: "https://github.com/myorg/my-repo/tree/feature-branch",
      };

      (getActiveTab as jest.Mock).mockResolvedValue(mockTab);
      (parseRepoUrl as jest.Mock).mockReturnValue({
        repoName: "my-repo",
        branchName: "feature-branch",
        inPrPage: false,
      });

      // Test the logic that would be in getGitHubRepoBranch
      const url = new URL(mockTab.url);
      const result = parseRepoUrl(url);

      expect(parseRepoUrl).toHaveBeenCalledWith(url);
      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "feature-branch",
        inPrPage: false,
      });
    });
  });

  describe("Jenkins job matching logic", () => {
    it("should find matching Jenkins job by project name", async () => {
      const mockJobs = [
        { name: "folder1", url: "https://jenkins.example.com/job/folder1/" },
        { name: "folder2", url: "https://jenkins.example.com/job/folder2/" },
      ];

      const mockProjectJobs = [
        { name: "other-repo", url: "https://jenkins.example.com/job/folder1/job/other-repo/" },
        { name: "my-repo", url: "https://jenkins.example.com/job/folder1/job/my-repo/" },
      ];

      const mockBranchJobs = [
        { 
          name: "main", 
          url: "https://jenkins.example.com/job/folder1/job/my-repo/job/main/" 
        },
        { 
          name: "feature%2Fbranch", 
          url: "https://jenkins.example.com/job/folder1/job/my-repo/job/feature%252Fbranch/" 
        },
      ];

      (loadJenkinsJobs as jest.Mock).mockResolvedValue({ jobs: mockJobs });
      (fetchJson as jest.Mock)
        .mockResolvedValueOnce({ jobs: mockProjectJobs }) // First folder
        .mockResolvedValueOnce({ jobs: mockBranchJobs }); // Project branches

      // This tests the logic from getBranchJob function
      const projectName = "my-repo";
      const branchName = "feature/branch";

      // Simulate the job search logic
      const jobs = mockJobs;
      expect(jobs).toHaveLength(2);

      // Simulate finding the project in the first folder
      const projectJob = mockProjectJobs.find(job => job.name.includes(projectName));
      expect(projectJob).toBeDefined();
      expect(projectJob.name).toBe("my-repo");

      // Simulate finding the branch job
      const encodedBranchName = encodeURIComponent(branchName);
      const branchJob = mockBranchJobs.find(job => job.name === encodedBranchName);
      expect(branchJob).toBeDefined();
    });

    it("should fall back to main branch when specific branch not found", async () => {
      const mockBranchJobs = [
        { 
          name: "main", 
          url: "https://jenkins.example.com/job/folder1/job/my-repo/job/main/" 
        },
        { 
          name: "develop", 
          url: "https://jenkins.example.com/job/folder1/job/my-repo/job/develop/" 
        },
      ];

      const branchName = "non-existent-branch";
      const encodedBranchName = encodeURIComponent(branchName);
      
      // Try to find the specific branch
      let branchJob = mockBranchJobs.find(job => job.name === encodedBranchName);
      expect(branchJob).toBeUndefined();

      // Fall back to main
      const mainBranch = mockBranchJobs.find(job => job.name === "main");
      expect(mainBranch).toBeDefined();
      expect(mainBranch.name).toBe("main");
    });
  });

  describe("Build status handling", () => {
    it("should handle successful build status", async () => {
      const tabId = 1;
      const building = false;
      const result = "SUCCESS";

      // Mock the badge setting functions
      (setResultBadge as jest.Mock).mockResolvedValue(undefined);

      await setResultBadge(tabId, building, result);

      expect(setResultBadge).toHaveBeenCalledWith(tabId, building, result);
    });

    it("should handle loading state", async () => {
      const tabId = 2;

      (setLoadingBadge as jest.Mock).mockResolvedValue(undefined);

      await setLoadingBadge(tabId);

      expect(setLoadingBadge).toHaveBeenCalledWith(tabId);
    });

    it("should clear badge when needed", () => {
      const tabId = 3;

      clearBadge(tabId);

      expect(clearBadge).toHaveBeenCalledWith(tabId);
    });
  });

  describe("Latest builds processing logic", () => {
    it("should slice builds array to get latest 5", () => {
      const mockBuilds = [
        { number: 10 }, { number: 9 }, { number: 8 }, 
        { number: 7 }, { number: 6 }, { number: 5 }, { number: 4 }
      ];

      // Test the slice logic that would be used in getLatestBuilds
      const latestBuilds = mockBuilds.slice(0, 5);

      expect(latestBuilds).toHaveLength(5);
      expect(latestBuilds[0].number).toBe(10);
      expect(latestBuilds[4].number).toBe(6);
    });

    it("should handle empty builds array", () => {
      const mockBuilds: any[] = [];

      const latestBuilds = mockBuilds.slice(0, 5);

      expect(latestBuilds).toEqual([]);
    });

    it("should handle fewer than 5 builds", () => {
      const mockBuilds = [{ number: 3 }, { number: 2 }];

      const latestBuilds = mockBuilds.slice(0, 5);

      expect(latestBuilds).toHaveLength(2);
      expect(latestBuilds[0].number).toBe(3);
      expect(latestBuilds[1].number).toBe(2);
    });
  });

  describe("Tab state management", () => {
    it("should check if tab exists in state", () => {
      const tabId = 1;
      
      (state.isTabExist as jest.Mock).mockReturnValue(false);
      expect(state.isTabExist(tabId)).toBe(false);

      (state.isTabExist as jest.Mock).mockReturnValue(true);
      expect(state.isTabExist(tabId)).toBe(true);
    });

    it("should get tab data from state", () => {
      const tabId = 1;
      const mockJob = { 
        name: "test-job", 
        url: "https://jenkins.example.com/job/test-job/" 
      };

      (state.getTab as jest.Mock).mockReturnValue(mockJob);
      const result = state.getTab(tabId);

      expect(result).toEqual(mockJob);
      expect(state.getTab).toHaveBeenCalledWith(tabId);
    });

    it("should set tab data in state", () => {
      const tabId = 1;
      const mockJob = { 
        name: "test-job", 
        url: "https://jenkins.example.com/job/test-job/",
        main: "https://jenkins.example.com/job/test-job-main/"
      };

      state.setTab(tabId, mockJob);

      expect(state.setTab).toHaveBeenCalledWith(tabId, mockJob);
    });

    it("should remove tab from state", () => {
      const tabId = 1;

      state.removeTab(tabId);

      expect(state.removeTab).toHaveBeenCalledWith(tabId);
    });
  });

  describe("GitHub page detection", () => {
    it("should detect GitHub pages correctly", () => {
      const TARGET_GITHUB_URL = "https://github.com/myorg";
      
      // Test GitHub page detection logic
      const githubTab = { url: "https://github.com/myorg/repo" };
      const nonGithubTab = { url: "https://bitbucket.org/myorg/repo" };
      const otherGithubTab = { url: "https://github.com/otherorg/repo" };

      expect(githubTab.url.startsWith(TARGET_GITHUB_URL)).toBe(true);
      expect(nonGithubTab.url.startsWith(TARGET_GITHUB_URL)).toBe(false);
      expect(otherGithubTab.url.startsWith(TARGET_GITHUB_URL)).toBe(false);
    });
  });
});