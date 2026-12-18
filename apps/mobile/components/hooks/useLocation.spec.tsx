import type * as LocationTypes from 'expo-location';
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import {
  useLocation,
  type UseLocationOptions,
  type UseLocationResult,
} from './useLocation';

const mockRequestForegroundPermissionsAsync = jest.fn();
const mockGetCurrentPositionAsync = jest.fn();
const mockWatchPositionAsync = jest.fn();

jest.mock('expo-location', () => ({
  getCurrentPositionAsync: (...args: unknown[]) =>
    mockGetCurrentPositionAsync(...args),
  requestForegroundPermissionsAsync: (...args: unknown[]) =>
    mockRequestForegroundPermissionsAsync(...args),
  watchPositionAsync: (...args: unknown[]) => mockWatchPositionAsync(...args),
}));

const grantedPermission = {
  granted: true,
} as LocationTypes.LocationPermissionResponse;
const deniedPermission = {
  granted: false,
} as LocationTypes.LocationPermissionResponse;
const firstLocation = {
  coords: { latitude: 10, longitude: 20 },
  timestamp: 1,
} as LocationTypes.LocationObject;
const secondLocation = {
  coords: { latitude: 30, longitude: 40 },
  timestamp: 2,
} as LocationTypes.LocationObject;

let result!: UseLocationResult;

function LocationProbe({ options }: { options?: UseLocationOptions }) {
  result = useLocation(options);
  return null;
}

function renderLocation(options?: UseLocationOptions) {
  let screen!: renderer.ReactTestRenderer;
  act(() => {
    screen = renderer.create(<LocationProbe options={options} />);
  });
  return screen;
}

describe('useLocation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRequestForegroundPermissionsAsync.mockResolvedValue(grantedPermission);
    mockGetCurrentPositionAsync.mockResolvedValue(firstLocation);
    mockWatchPositionAsync.mockResolvedValue({ remove: jest.fn() });
  });

  it('requests permission before reading location and reuses a grant', async () => {
    const screen = renderLocation({
      distanceInterval: 25,
      mayShowUserSettingsDialog: true,
      timeInterval: 1000,
    });

    expect(result.location).toBeNull();
    expect(result.isLoading).toBe(false);
    await act(async () => {
      await result.getCurrentLocation();
    });

    expect(mockRequestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockGetCurrentPositionAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        distanceInterval: 25,
        mayShowUserSettingsDialog: true,
        timeInterval: 1000,
      }),
    );
    expect(result.location).toBe(firstLocation);
    expect(result.permission).toBe(grantedPermission);
    expect(result.isLoading).toBe(false);

    await act(async () => {
      await result.getCurrentLocation();
    });
    expect(mockRequestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    act(() => screen.unmount());
  });

  it('returns null when permission is denied and exposes the denial', async () => {
    mockRequestForegroundPermissionsAsync.mockResolvedValue(deniedPermission);
    const screen = renderLocation();

    await act(async () => {
      await expect(result.getCurrentLocation()).resolves.toBeNull();
    });
    expect(result.error?.message).toBe(
      'Foreground location permission was denied.',
    );
    expect(result.permission).toBe(deniedPermission);
    expect(mockGetCurrentPositionAsync).not.toHaveBeenCalled();

    await act(async () => {
      await expect(result.startWatching()).resolves.toBe(false);
    });
    expect(mockWatchPositionAsync).not.toHaveBeenCalled();
    act(() => screen.unmount());
  });

  it('normalizes location and watch failures and clears errors before retrying', async () => {
    const screen = renderLocation();
    mockGetCurrentPositionAsync
      .mockRejectedValueOnce(new Error('position failed'))
      .mockRejectedValueOnce('unknown position failure');

    await act(async () => {
      await expect(result.getCurrentLocation()).resolves.toBeNull();
    });
    expect(result.error?.message).toBe('position failed');

    await act(async () => {
      await expect(result.getCurrentLocation()).resolves.toBeNull();
    });
    expect(result.error?.message).toBe('Unable to get the current location.');

    mockWatchPositionAsync
      .mockRejectedValueOnce(new Error('watch failed'))
      .mockRejectedValueOnce('unknown watch failure');
    await act(async () => {
      await expect(result.startWatching()).resolves.toBe(false);
    });
    expect(result.error?.message).toBe('watch failed');

    await act(async () => {
      await expect(result.startWatching()).resolves.toBe(false);
    });
    expect(result.error?.message).toBe('Unable to watch the current location.');
    act(() => screen.unmount());
  });

  it('updates locations while watching and removes prior subscriptions', async () => {
    const firstSubscription = { remove: jest.fn() };
    const secondSubscription = { remove: jest.fn() };
    let updateLocation:
      | ((nextLocation: LocationTypes.LocationObject) => void)
      | undefined;
    mockWatchPositionAsync
      .mockImplementationOnce(async (_options, listener) => {
        updateLocation = listener;
        return firstSubscription;
      })
      .mockResolvedValueOnce(secondSubscription);
    const screen = renderLocation();

    await act(async () => {
      await expect(result.startWatching()).resolves.toBe(true);
    });
    expect(result.isWatching).toBe(true);
    act(() => updateLocation?.(secondLocation));
    expect(result.location).toBe(secondLocation);

    await act(async () => {
      await expect(result.startWatching()).resolves.toBe(true);
    });
    expect(firstSubscription.remove).toHaveBeenCalledTimes(1);
    expect(result.isWatching).toBe(true);

    act(() => result.stopWatching());
    expect(secondSubscription.remove).toHaveBeenCalledTimes(1);
    expect(result.isWatching).toBe(false);
    act(() => screen.unmount());
    act(() => updateLocation?.(firstLocation));
    act(() => result.stopWatching());
  });

  it('automatically reads the current location when watching is disabled', async () => {
    const screen = renderLocation({ autoStart: true });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(mockGetCurrentPositionAsync).toHaveBeenCalledTimes(1);
    expect(result.location).toBe(firstLocation);
    act(() => screen.unmount());
  });

  it('starts automatically and cleans up a watch that resolves after unmount', async () => {
    const subscription = { remove: jest.fn() };
    mockWatchPositionAsync.mockResolvedValue(subscription);
    let screen = renderLocation({ autoStart: true, watch: true });

    await act(async () => {
      await Promise.resolve();
    });
    expect(result.isWatching).toBe(true);
    act(() => screen.unmount());
    expect(subscription.remove).toHaveBeenCalledTimes(1);

    let resolvePermission!: (
      permission: LocationTypes.LocationPermissionResponse,
    ) => void;
    mockRequestForegroundPermissionsAsync.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePermission = resolve;
        }),
    );
    const pendingSubscription = { remove: jest.fn() };
    mockWatchPositionAsync.mockResolvedValue(pendingSubscription);
    screen = renderLocation();
    let watching!: Promise<boolean>;
    act(() => {
      watching = result.startWatching();
    });
    act(() => screen.unmount());

    await act(async () => {
      resolvePermission(grantedPermission);
      await expect(watching).resolves.toBe(true);
    });
    expect(pendingSubscription.remove).toHaveBeenCalledTimes(1);
  });

  it('ignores a current location that resolves after unmount', async () => {
    let resolvePosition!: (location: LocationTypes.LocationObject) => void;
    mockGetCurrentPositionAsync.mockReturnValue(
      new Promise<LocationTypes.LocationObject>((resolve) => {
        resolvePosition = resolve;
      }),
    );
    const screen = renderLocation();
    let pendingLocation!: Promise<LocationTypes.LocationObject | null>;

    await act(async () => {
      pendingLocation = result.getCurrentLocation();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(mockGetCurrentPositionAsync).toHaveBeenCalledTimes(1);

    act(() => screen.unmount());
    await act(async () => {
      resolvePosition(firstLocation);
      await expect(pendingLocation).resolves.toBe(firstLocation);
    });
  });

  it('does not set a location error when a request fails after unmount', async () => {
    let rejectPosition!: (reason?: unknown) => void;
    mockGetCurrentPositionAsync.mockReturnValue(
      new Promise<LocationTypes.LocationObject>((_resolve, reject) => {
        rejectPosition = reject;
      }),
    );
    const screen = renderLocation();
    let pendingLocation!: Promise<LocationTypes.LocationObject | null>;

    await act(async () => {
      pendingLocation = result.getCurrentLocation();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    act(() => screen.unmount());

    await act(async () => {
      rejectPosition(new Error('late position failure'));
      await expect(pendingLocation).resolves.toBeNull();
    });
  });

  it('does not set a watch error when watching fails after unmount', async () => {
    let rejectWatch!: (reason?: unknown) => void;
    mockWatchPositionAsync.mockReturnValue(
      new Promise<LocationTypes.LocationSubscription>((_resolve, reject) => {
        rejectWatch = reject;
      }),
    );
    const screen = renderLocation();
    let pendingWatch!: Promise<boolean>;

    await act(async () => {
      pendingWatch = result.startWatching();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(mockWatchPositionAsync).toHaveBeenCalledTimes(1);

    act(() => screen.unmount());
    await act(async () => {
      rejectWatch(new Error('late watch failure'));
      await expect(pendingWatch).resolves.toBe(false);
    });
  });
});
