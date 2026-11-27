using System.Runtime.CompilerServices;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Threading;
using Avalonia.VisualTree;

namespace WoodFactoryErp.Desktop;

/// <summary>Transient visual scroll indicators; scrolling, range and offsets remain native.</summary>
internal static class TransientScrollbars
{
    private static readonly ConditionalWeakTable<ScrollViewer, Activity> Activities = new();
    private static bool initialized;

    internal static void Initialize()
    {
        if (initialized) return;
        initialized = true;
        Control.LoadedEvent.AddClassHandler<ScrollViewer>((viewer, e) =>
        {
            if (ReferenceEquals(e.Source, viewer)) Activities.GetValue(viewer, v => new Activity(v)).Attach();
        });
    }

    private sealed class Activity
    {
        private readonly ScrollViewer viewer;
        private readonly DispatcherTimer timer;
        private bool attached, dragging;

        internal Activity(ScrollViewer viewer)
        {
            this.viewer = viewer;
            var app = Application.Current;
            var delay = app is not null && app.TryGetResource("ScrollIdleDelay", app.ActualThemeVariant, out var value) && value is TimeSpan span ? span : TimeSpan.FromMilliseconds(900);
            timer = new DispatcherTimer { Interval = delay };
            timer.Tick += (_, _) => { timer.Stop(); if (!dragging) viewer.Classes.Set("scrolling", false); };
            viewer.Unloaded += (_, _) => Detach();
        }

        internal void Attach()
        {
            if (attached) return;
            attached = true;
            viewer.Classes.Set("scrolling", false);
            viewer.ScrollChanged += Changed;
            viewer.AddHandler(InputElement.PointerPressedEvent, Pressed, RoutingStrategies.Tunnel, true);
            viewer.AddHandler(InputElement.PointerReleasedEvent, Released, RoutingStrategies.Tunnel, true);
        }

        private void Changed(object? sender, ScrollChangedEventArgs e)
        {
            if (!ReferenceEquals(e.Source, viewer) || e.OffsetDelta == default) return;
            Show();
        }

        private void Show()
        {
            viewer.Classes.Set("scrolling", true);
            timer.Stop();
            if (!dragging) timer.Start();
        }

        private void Pressed(object? sender, PointerPressedEventArgs e)
        {
            if (e.Source is not Visual visual) return;
            var bar = visual as ScrollBar ?? visual.GetVisualAncestors().OfType<ScrollBar>().FirstOrDefault();
            if (bar?.GetVisualAncestors().OfType<ScrollViewer>().FirstOrDefault() != viewer) return;
            dragging = true; Show();
        }

        private void Released(object? sender, PointerReleasedEventArgs e)
        {
            if (!dragging) return;
            dragging = false; Show();
        }

        private void Detach()
        {
            if (!attached) return;
            attached = false; dragging = false; timer.Stop(); viewer.Classes.Set("scrolling", false);
            viewer.ScrollChanged -= Changed;
            viewer.RemoveHandler(InputElement.PointerPressedEvent, Pressed);
            viewer.RemoveHandler(InputElement.PointerReleasedEvent, Released);
        }
    }
}
