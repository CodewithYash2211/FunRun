import { act, renderHook, waitFor } from "@testing-library/react-native";
import { clearAvatarCache, useAvatar } from "../fitness/avatar";

const mockAvatarPath = jest.fn();
const mockSignedUrl = jest.fn();

jest.mock("../auth", () => ({
  useAuth: () => ({
    session: { user: { id: "viewer" }, access_token: "fixture-token" },
  }),
  supabase: {
    rpc: () => ({
      setHeader: () => ({
        abortSignal: () => mockAvatarPath(),
      }),
    }),
    storage: { from: () => ({ createSignedUrl: mockSignedUrl }) },
  },
}));

jest.mock("../session", () => ({ useSession: () => ({ demo: false }) }));

beforeEach(() => {
  clearAvatarCache();
  mockAvatarPath.mockReset();
  mockSignedUrl.mockReset();
});

test("privacy changes hide a loaded avatar and invalidate the viewer scope", async () => {
  mockAvatarPath.mockResolvedValueOnce({ data: "athlete/avatar.jpg" });
  mockAvatarPath.mockResolvedValueOnce({ data: null });
  mockSignedUrl.mockResolvedValueOnce({
    data: { signedUrl: "https://fixture.invalid/avatar.jpg" },
  });
  const { result } = renderHook(() => useAvatar("athlete"));
  await waitFor(() => expect(result.current.record?.uri).toBeDefined());
  const before = result.current.scope;

  act(() => clearAvatarCache());
  expect(result.current.record?.uri).toBeUndefined();
  expect(result.current.scope).not.toBe(before);
  await waitFor(() => expect(result.current.record?.path).toBeNull());
});

test("a signed URL already in flight cannot restore a revoked avatar", async () => {
  let resolveSigned!: (value: { data: { signedUrl: string } }) => void;
  mockAvatarPath.mockResolvedValueOnce({ data: "athlete/avatar.jpg" });
  mockAvatarPath.mockResolvedValueOnce({ data: null });
  mockSignedUrl.mockReturnValueOnce(
    new Promise((resolve) => {
      resolveSigned = resolve;
    }),
  );
  const { result } = renderHook(() => useAvatar("athlete"));
  await waitFor(() => expect(mockSignedUrl).toHaveBeenCalledTimes(1));
  const previous = result.current.fresh();
  act(() => clearAvatarCache());
  await waitFor(() => expect(result.current.record?.path).toBeNull());

  await act(async () => {
    resolveSigned({
      data: { signedUrl: "https://fixture.invalid/avatar.jpg" },
    });
    await expect(previous).resolves.toBeUndefined();
  });
  expect(result.current.record?.uri).toBeUndefined();
});
