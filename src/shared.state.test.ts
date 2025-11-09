import { AppState } from "./shared.state";

describe("AppState", () => {
  let appState: AppState;

  beforeEach(() => {
    appState = new AppState();
  });

  describe("tab management", () => {
    it("should set and get tab data", () => {
      const mockJob = {
        name: "test-job",
        url: "https://jenkins.example.com/job/test-job/",
        main: "https://jenkins.example.com/job/test-job-main/",
      };

      appState.setTab(1, mockJob);
      const retrievedJob = appState.getTab(1);

      expect(retrievedJob).toEqual(mockJob);
    });

    it("should return undefined for non-existent tab", () => {
      const result = appState.getTab(999);
      expect(result).toBeUndefined();
    });

    it("should check if tab exists", () => {
      const mockJob = { name: "test", url: "http://test.com" };
      
      expect(appState.isTabExist(1)).toBe(false);
      
      appState.setTab(1, mockJob);
      expect(appState.isTabExist(1)).toBe(true);
    });

    it("should remove tab data", () => {
      const mockJob = { name: "test", url: "http://test.com" };
      
      appState.setTab(1, mockJob);
      expect(appState.isTabExist(1)).toBe(true);
      
      appState.removeTab(1);
      expect(appState.isTabExist(1)).toBe(false);
      expect(appState.getTab(1)).toBeUndefined();
    });

    it("should handle multiple tabs", () => {
      const job1 = { name: "job1", url: "http://job1.com" };
      const job2 = { name: "job2", url: "http://job2.com" };
      const job3 = { name: "job3", url: "http://job3.com" };

      appState.setTab(1, job1);
      appState.setTab(2, job2);
      appState.setTab(3, job3);

      expect(appState.getTab(1)).toEqual(job1);
      expect(appState.getTab(2)).toEqual(job2);
      expect(appState.getTab(3)).toEqual(job3);
      expect(appState.isTabExist(1)).toBe(true);
      expect(appState.isTabExist(2)).toBe(true);
      expect(appState.isTabExist(3)).toBe(true);
    });

    it("should overwrite existing tab data", () => {
      const job1 = { name: "job1", url: "http://job1.com" };
      const job2 = { name: "job2", url: "http://job2.com" };

      appState.setTab(1, job1);
      expect(appState.getTab(1)).toEqual(job1);

      appState.setTab(1, job2);
      expect(appState.getTab(1)).toEqual(job2);
    });

    it("should handle removing non-existent tab", () => {
      expect(() => appState.removeTab(999)).not.toThrow();
      expect(appState.isTabExist(999)).toBe(false);
    });
  });

  describe("Jenkins reachability", () => {
    it("should default to false for Jenkins reachable status", () => {
      expect(appState.getJenkinsReachable()).toBe(false);
    });

    it("should set and get Jenkins reachable status", () => {
      appState.setJenkinsReachable(true);
      expect(appState.getJenkinsReachable()).toBe(true);

      appState.setJenkinsReachable(false);
      expect(appState.getJenkinsReachable()).toBe(false);
    });

    it("should maintain Jenkins reachable status independently of tab data", () => {
      const mockJob = { name: "test", url: "http://test.com" };
      
      appState.setJenkinsReachable(true);
      appState.setTab(1, mockJob);
      
      expect(appState.getJenkinsReachable()).toBe(true);
      
      appState.removeTab(1);
      expect(appState.getJenkinsReachable()).toBe(true);
      
      appState.setJenkinsReachable(false);
      expect(appState.getJenkinsReachable()).toBe(false);
    });
  });

  describe("state isolation", () => {
    it("should maintain separate state instances", () => {
      const state1 = new AppState();
      const state2 = new AppState();

      const job1 = { name: "job1", url: "http://job1.com" };
      const job2 = { name: "job2", url: "http://job2.com" };

      state1.setTab(1, job1);
      state1.setJenkinsReachable(true);

      state2.setTab(1, job2);
      state2.setJenkinsReachable(false);

      expect(state1.getTab(1)).toEqual(job1);
      expect(state2.getTab(1)).toEqual(job2);
      expect(state1.getJenkinsReachable()).toBe(true);
      expect(state2.getJenkinsReachable()).toBe(false);
    });
  });

  describe("edge cases", () => {
    it("should handle numeric tab IDs correctly", () => {
      const job = { name: "test", url: "http://test.com" };
      
      appState.setTab(0, job);
      expect(appState.isTabExist(0)).toBe(true);
      expect(appState.getTab(0)).toEqual(job);
      
      appState.setTab(-1, job);
      expect(appState.isTabExist(-1)).toBe(true);
      expect(appState.getTab(-1)).toEqual(job);
    });

    it("should handle null/undefined job data", () => {
      appState.setTab(1, null);
      expect(appState.getTab(1)).toBeNull();
      expect(appState.isTabExist(1)).toBe(true);

      appState.setTab(2, undefined);
      expect(appState.getTab(2)).toBeUndefined();
      expect(appState.isTabExist(2)).toBe(true);
    });

    it("should handle complex job objects", () => {
      const complexJob = {
        name: "complex-job",
        url: "https://jenkins.example.com/job/complex-job/",
        main: "https://jenkins.example.com/job/complex-job-main/",
        lastBuild: {
          number: 42,
          url: "https://jenkins.example.com/job/complex-job/42/",
          result: "SUCCESS",
          building: false,
        },
        builds: [{ number: 42 }, { number: 41 }, { number: 40 }],
      };

      appState.setTab(1, complexJob);
      const retrieved = appState.getTab(1);

      expect(retrieved).toEqual(complexJob);
      expect(retrieved.lastBuild.number).toBe(42);
      expect(retrieved.builds).toHaveLength(3);
    });
  });
});