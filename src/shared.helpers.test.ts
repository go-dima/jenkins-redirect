import {
  setResultBadge,
  setLoadingBadge,
  clearBadge,
  getActiveTab,
  parseRepoUrl,
} from "./shared.helpers";

describe("shared.helpers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset chrome mocks to default behavior
    (chrome.action.setBadgeText as jest.Mock).mockImplementation(() => {});
    (chrome.action.setBadgeBackgroundColor as jest.Mock).mockImplementation(() => {});
  });

  describe("setResultBadge", () => {
    it("should set success badge with green color", async () => {
      await setResultBadge(1, false, "SUCCESS");

      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({
        text: "V",
        tabId: 1,
      });
      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: "#00FF00",
        tabId: 1,
      });
    });

    it("should set failure badge with red color", async () => {
      await setResultBadge(2, false, "FAILURE");

      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({
        text: "X",
        tabId: 2,
      });
      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: "#FF0000",
        tabId: 2,
      });
    });

    it("should set aborted badge with orange color", async () => {
      await setResultBadge(3, false, "ABORTED");

      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({
        text: "-",
        tabId: 3,
      });
      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: "#FFA500",
        tabId: 3,
      });
    });

    it("should set blue background when building", async () => {
      await setResultBadge(4, true, "SUCCESS");

      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: "#0000FF",
        tabId: 4,
      });
    });

    it("should handle unknown result gracefully", async () => {
      await setResultBadge(5, false, "UNKNOWN");

      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({
        text: undefined,
        tabId: 5,
      });
      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: undefined,
        tabId: 5,
      });
    });

    it("should handle chrome API errors gracefully", async () => {
      (chrome.action.setBadgeText as jest.Mock).mockImplementation(() => {
        throw new Error("Chrome API error");
      });

      await expect(setResultBadge(6, false, "SUCCESS")).resolves.not.toThrow();
    });
  });

  describe("setLoadingBadge", () => {
    it("should set loading badge with dot text and gray background", async () => {
      await setLoadingBadge(7);

      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({
        text: ".",
        tabId: 7,
      });
      expect(chrome.action.setBadgeBackgroundColor).toHaveBeenCalledWith({
        color: "#808080",
        tabId: 7,
      });
    });
  });

  describe("clearBadge", () => {
    it("should clear badge text", () => {
      clearBadge(8);

      expect(chrome.action.setBadgeText).toHaveBeenCalledWith({
        text: "",
        tabId: 8,
      });
    });
  });

  describe("getActiveTab", () => {
    it("should return the first active tab", async () => {
      const mockTab = { id: 1, url: "https://github.com/test/repo" };
      (chrome.tabs.query as jest.Mock).mockResolvedValue([mockTab]);

      const result = await getActiveTab();

      expect(chrome.tabs.query).toHaveBeenCalledWith({
        active: true,
        currentWindow: true,
      });
      expect(result).toBe(mockTab);
    });
  });

  describe("parseRepoUrl", () => {
    it("should parse repository URL with specific branch", () => {
      const url = new URL("https://github.com/myorg/my-repo/tree/feature-branch");
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "feature-branch",
        inPrPage: false,
      });
    });

    it("should parse repository URL with complex branch path", () => {
      const url = new URL(
        "https://github.com/myorg/my-repo/tree/feature/complex-branch"
      );
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "feature/complex-branch",
        inPrPage: false,
      });
    });

    it("should parse repository URL with branch and file path", () => {
      const url = new URL(
        "https://github.com/myorg/my-repo/tree/feature-branch/src/file.ts"
      );
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "feature-branch/src/file.ts",
        inPrPage: false,
      });
    });

    it("should parse repository URL without branch (defaults to main)", () => {
      const url = new URL("https://github.com/myorg/my-repo");
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "main",
        inPrPage: false,
      });
    });

    it("should parse pull request URL", () => {
      const url = new URL("https://github.com/myorg/my-repo/pull/123");
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "",
        inPrPage: true,
      });
    });

    it("should handle repository with different structure", () => {
      const url = new URL("https://github.com/myorg/my-repo/issues");
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: "my-repo",
        branchName: "main",
        inPrPage: false,
      });
    });

    it("should handle empty path parts", () => {
      const url = new URL("https://github.com/myorg/");
      const result = parseRepoUrl(url);

      expect(result).toEqual({
        repoName: undefined,
        branchName: "main",
        inPrPage: false,
      });
    });
  });
});