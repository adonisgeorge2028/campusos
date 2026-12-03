#import <Cocoa/Cocoa.h>
#import <CoreGraphics/CoreGraphics.h>
#import <WebKit/WebKit.h>

static NSString *const kBaseURL = @"https://campusos2028.vercel.app";
static const CGFloat kCornerRadius = 26.0;

@class AppDelegate;

#pragma mark - Helpers

static NSArray<NSString *> *WidgetKinds(void) {
    return @[ @"today", @"focus", @"week", @"alerts" ];
}

static NSString *TitleForKind(NSString *kind) {
    if ([kind isEqualToString:@"today"]) return @"Today";
    if ([kind isEqualToString:@"focus"]) return @"Focus";
    if ([kind isEqualToString:@"week"]) return @"Week";
    return @"Alerts";
}

static NSSize BaseSizeForKind(NSString *kind) {
    if ([kind isEqualToString:@"today"]) return NSMakeSize(380, 420);
    if ([kind isEqualToString:@"focus"]) return NSMakeSize(340, 380);
    if ([kind isEqualToString:@"week"]) return NSMakeSize(460, 360);
    return NSMakeSize(340, 330);
}

static NSSize MinSizeForKind(NSString *kind) {
    if ([kind isEqualToString:@"today"]) return NSMakeSize(300, 330);
    if ([kind isEqualToString:@"focus"]) return NSMakeSize(280, 300);
    if ([kind isEqualToString:@"week"]) return NSMakeSize(360, 280);
    return NSMakeSize(280, 280);
}

static CGFloat ScaleForPreset(NSString *preset) {
    if ([preset isEqualToString:@"small"]) return 0.85;
    if ([preset isEqualToString:@"large"]) return 1.18;
    return 1.0;
}

static NSString *LabelForPreset(NSString *preset) {
    if ([preset isEqualToString:@"small"]) return @"Small";
    if ([preset isEqualToString:@"large"]) return @"Large";
    return @"Medium";
}

static NSArray<NSArray<NSString *> *> *Skins(void) {
    return @[
        @[ @"aurora", @"Aurora" ],
        @[ @"frost", @"Frost" ],
        @[ @"tint", @"Tint" ],
        @[ @"noir", @"Noir" ],
    ];
}

#pragma mark - Script bridge

@interface ScriptBridge : NSObject <WKScriptMessageHandler>
@property (nonatomic, weak) AppDelegate *delegate;
- (instancetype)initWithDelegate:(AppDelegate *)delegate;
@end

#pragma mark - Widget window

@interface WidgetWindow : NSWindow <WKNavigationDelegate, NSWindowDelegate>
@property (nonatomic, copy) NSString *kind;
@property (nonatomic, strong) WKWebView *webView;
@property (nonatomic, strong) ScriptBridge *bridge;
- (instancetype)initWithKind:(NSString *)kind controller:(AppDelegate *)controller;
- (void)loadSkin:(NSString *)skin;
- (void)applyLevel:(NSWindowLevel)level behavior:(NSWindowCollectionBehavior)behavior;
- (void)saveFrame;
@end

#pragma mark - App delegate

@interface AppDelegate : NSObject <NSApplicationDelegate, NSMenuDelegate, WKNavigationDelegate, NSWindowDelegate>
@property (nonatomic, strong) NSMutableDictionary<NSString *, WidgetWindow *> *windows;
@property (nonatomic, strong) NSStatusItem *statusItem;
@property (nonatomic, strong) NSWindow *signInWindow;
@property (nonatomic, strong) WKWebView *signInWebView;
@property (nonatomic, strong) NSTimer *signInPoll;
- (void)openSignIn;
@end

#pragma mark - Script bridge implementation

@implementation ScriptBridge

- (instancetype)initWithDelegate:(AppDelegate *)delegate {
    self = [super init];
    if (self) {
        _delegate = delegate;
    }
    return self;
}

- (void)userContentController:(WKUserContentController *)userContentController
      didReceiveScriptMessage:(WKScriptMessage *)message {
    if (![message.name isEqualToString:@"campusos"]) return;
    if ([message.body isKindOfClass:[NSString class]] &&
        [message.body isEqualToString:@"signin"]) {
        [self.delegate openSignIn];
    }
}

@end

#pragma mark - Widget window implementation

@implementation WidgetWindow

- (instancetype)initWithKind:(NSString *)kind controller:(AppDelegate *)controller {
    NSSize size = BaseSizeForKind(kind);
    self = [super initWithContentRect:NSMakeRect(0, 0, size.width, size.height)
                            styleMask:(NSWindowStyleMaskBorderless | NSWindowStyleMaskResizable)
                              backing:NSBackingStoreBuffered
                                defer:NO];
    if (!self) return nil;

    _kind = [kind copy];

    WKWebViewConfiguration *configuration = [[WKWebViewConfiguration alloc] init];
    configuration.websiteDataStore = [WKWebsiteDataStore defaultDataStore];
    configuration.defaultWebpagePreferences.allowsContentJavaScript = YES;
    _bridge = [[ScriptBridge alloc] initWithDelegate:controller];
    [configuration.userContentController addScriptMessageHandler:_bridge name:@"campusos"];

    _webView = [[WKWebView alloc] initWithFrame:NSMakeRect(0, 0, size.width, size.height)
                                  configuration:configuration];
    _webView.navigationDelegate = self;
    _webView.underPageBackgroundColor = [NSColor clearColor];
    _webView.autoresizingMask = (NSViewWidthSizable | NSViewHeightSizable);

    self.opaque = NO;
    self.backgroundColor = [NSColor clearColor];
    self.hasShadow = YES;
    self.movableByWindowBackground = NO;
    self.releasedWhenClosed = NO;
    self.minSize = MinSizeForKind(kind);
    self.delegate = self;

    NSView *container = [[NSView alloc] initWithFrame:NSMakeRect(0, 0, size.width, size.height)];
    container.wantsLayer = YES;
    container.layer.cornerRadius = kCornerRadius;
    container.layer.masksToBounds = YES;

    NSVisualEffectView *vibrancy = [[NSVisualEffectView alloc] initWithFrame:container.bounds];
    vibrancy.autoresizingMask = (NSViewWidthSizable | NSViewHeightSizable);
    vibrancy.material = NSVisualEffectMaterialHUDWindow;
    vibrancy.blendingMode = NSVisualEffectBlendingModeBehindWindow;
    vibrancy.state = NSVisualEffectStateActive;
    vibrancy.wantsLayer = YES;
    vibrancy.layer.cornerRadius = kCornerRadius;
    vibrancy.layer.masksToBounds = YES;
    [container addSubview:vibrancy];

    [container addSubview:_webView];
    self.contentView = container;

    return self;
}

- (BOOL)canBecomeKeyWindow {
    return YES;
}

- (BOOL)canBecomeMainWindow {
    return YES;
}

- (void)loadSkin:(NSString *)skin {
    NSURLComponents *components = [NSURLComponents componentsWithString:
        [kBaseURL stringByAppendingFormat:@"/widgets/embed/%@", self.kind]];
    components.queryItems = @[ [NSURLQueryItem queryItemWithName:@"skin" value:skin] ];
    if (!components.URL) return;
    [self.webView loadRequest:[NSURLRequest requestWithURL:components.URL]];
}

- (void)applyLevel:(NSWindowLevel)level behavior:(NSWindowCollectionBehavior)behavior {
    self.level = level;
    self.collectionBehavior = behavior;
}

- (void)saveFrame {
    [[NSUserDefaults standardUserDefaults] setObject:NSStringFromRect(self.frame)
                                             forKey:[@"frame." stringByAppendingString:self.kind]];
}

- (void)windowDidMove:(NSNotification *)notification {
    [self saveFrame];
}

- (void)windowDidResize:(NSNotification *)notification {
    [self saveFrame];
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    NSLog(@"CampusOS widget %@ loaded %@", self.kind, webView.URL.absoluteString);
}

- (void)webView:(WKWebView *)webView
    didFailProvisionalNavigation:(WKNavigation *)navigation
                       withError:(NSError *)error {
    NSLog(@"CampusOS widget %@ failed: %@", self.kind, error.localizedDescription);
}

- (void)webView:(WKWebView *)webView
    decidePolicyForNavigationAction:(WKNavigationAction *)navigationAction
                    decisionHandler:(void (^)(WKNavigationActionPolicy))decisionHandler {
    NSURL *url = navigationAction.request.URL;
    if (!url || [url.scheme isEqualToString:@"about"]) {
        decisionHandler(WKNavigationActionPolicyAllow);
        return;
    }
    BOOL isEmbed = [url.host isEqualToString:[NSURL URLWithString:kBaseURL].host] &&
                   [url.path hasPrefix:@"/widgets/embed/"];
    if (isEmbed) {
        decisionHandler(WKNavigationActionPolicyAllow);
        return;
    }
    if (navigationAction.navigationType == WKNavigationTypeLinkActivated) {
        [[NSWorkspace sharedWorkspace] openURL:url];
        decisionHandler(WKNavigationActionPolicyCancel);
        return;
    }
    decisionHandler(WKNavigationActionPolicyAllow);
}

@end

#pragma mark - App delegate implementation

@implementation AppDelegate

- (instancetype)init {
    self = [super init];
    if (self) {
        _windows = [NSMutableDictionary dictionary];
    }
    return self;
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    [NSApp setActivationPolicy:NSApplicationActivationPolicyAccessory];

    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    for (NSString *kind in WidgetKinds()) {
        WidgetWindow *window = [[WidgetWindow alloc] initWithKind:kind controller:self];
        self.windows[kind] = window;

        NSString *stored = [defaults stringForKey:[@"frame." stringByAppendingString:kind]];
        NSRect frame = stored ? NSRectFromString(stored) : NSZeroRect;
        if (stored && frame.size.width > 100 && frame.size.height > 100 &&
            [self frameIntersectsScreen:frame]) {
            [window setFrame:frame display:NO];
        } else {
            [window setFrame:[self defaultFrameForKind:kind] display:NO];
        }
        [window loadSkin:[self currentSkin]];
    }

    [self applyWindowOptions];
    [self restoreVisibility];
    [self installStatusItem];
    [self installDragMonitor];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {
    return NO;
}

#pragma mark Preferences

- (NSString *)currentSkin {
    NSString *value = [[NSUserDefaults standardUserDefaults] stringForKey:@"skin"];
    return value ?: @"aurora";
}

- (NSString *)currentSize {
    NSString *value = [[NSUserDefaults standardUserDefaults] stringForKey:@"size"];
    return value ?: @"medium";
}

- (BOOL)floats {
    return [[NSUserDefaults standardUserDefaults] boolForKey:@"float"];
}

- (BOOL)allSpaces {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    if ([defaults objectForKey:@"allSpaces"] == nil) return YES;
    return [defaults boolForKey:@"allSpaces"];
}

- (BOOL)isVisible:(NSString *)kind {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    NSString *key = [@"visible." stringByAppendingString:kind];
    if ([defaults objectForKey:key] == nil) return YES;
    return [defaults boolForKey:key];
}

#pragma mark Menu bar

- (void)installStatusItem {
    self.statusItem = [[NSStatusBar systemStatusBar] statusItemWithLength:NSVariableStatusItemLength];
    NSImage *image = [NSImage imageWithSystemSymbolName:@"square.grid.2x2"
                               accessibilityDescription:@"CampusOS Widgets"];
    image.template = YES;
    self.statusItem.button.image = image;
    self.statusItem.button.toolTip = @"CampusOS Widgets";

    NSMenu *menu = [[NSMenu alloc] init];
    menu.delegate = self;
    self.statusItem.menu = menu;
    [self rebuildMenu:menu];
}

- (void)menuNeedsUpdate:(NSMenu *)menu {
    [self rebuildMenu:menu];
}

- (NSMenuItem *)itemWithTitle:(NSString *)title action:(SEL)action {
    NSMenuItem *item = [[NSMenuItem alloc] initWithTitle:title action:action keyEquivalent:@""];
    item.target = self;
    return item;
}

- (void)rebuildMenu:(NSMenu *)menu {
    [menu removeAllItems];

    NSMenuItem *header = [[NSMenuItem alloc] initWithTitle:@"CampusOS Widgets" action:nil keyEquivalent:@""];
    header.enabled = NO;
    [menu addItem:header];
    [menu addItem:[NSMenuItem separatorItem]];

    [menu addItem:[self itemWithTitle:@"Show All Widgets" action:@selector(showAllWidgets)]];
    [menu addItem:[self itemWithTitle:@"Hide All Widgets" action:@selector(hideAllWidgets)]];
    [menu addItem:[NSMenuItem separatorItem]];

    for (NSString *kind in WidgetKinds()) {
        NSMenuItem *entry = [self itemWithTitle:[TitleForKind(kind) stringByAppendingString:@" Widget"]
                                        action:@selector(toggleWidget:)];
        entry.representedObject = kind;
        entry.state = [self isVisible:kind] ? NSControlStateValueOn : NSControlStateValueOff;
        [menu addItem:entry];
    }

    [menu addItem:[NSMenuItem separatorItem]];

    NSMenuItem *finishItem = [[NSMenuItem alloc] initWithTitle:@"Glass Finish" action:nil keyEquivalent:@""];
    NSMenu *finishMenu = [[NSMenu alloc] init];
    for (NSArray<NSString *> *option in Skins()) {
        NSMenuItem *entry = [self itemWithTitle:option[1] action:@selector(selectSkin:)];
        entry.representedObject = option[0];
        entry.state = [[self currentSkin] isEqualToString:option[0]]
            ? NSControlStateValueOn : NSControlStateValueOff;
        [finishMenu addItem:entry];
    }
    finishItem.submenu = finishMenu;
    [menu addItem:finishItem];

    NSMenuItem *sizeItem = [[NSMenuItem alloc] initWithTitle:@"Widget Size" action:nil keyEquivalent:@""];
    NSMenu *sizeMenu = [[NSMenu alloc] init];
    for (NSString *preset in @[ @"small", @"medium", @"large" ]) {
        NSMenuItem *entry = [self itemWithTitle:LabelForPreset(preset) action:@selector(selectSize:)];
        entry.representedObject = preset;
        entry.state = [[self currentSize] isEqualToString:preset]
            ? NSControlStateValueOn : NSControlStateValueOff;
        [sizeMenu addItem:entry];
    }
    sizeItem.submenu = sizeMenu;
    [menu addItem:sizeItem];

    [menu addItem:[NSMenuItem separatorItem]];

    NSMenuItem *floatItem = [self itemWithTitle:@"Float Above Windows" action:@selector(toggleFloat)];
    floatItem.state = [self floats] ? NSControlStateValueOn : NSControlStateValueOff;
    [menu addItem:floatItem];

    NSMenuItem *spacesItem = [self itemWithTitle:@"Show on All Spaces" action:@selector(toggleAllSpaces)];
    spacesItem.state = [self allSpaces] ? NSControlStateValueOn : NSControlStateValueOff;
    [menu addItem:spacesItem];

    [menu addItem:[self itemWithTitle:@"Reset Widget Positions" action:@selector(resetPositions)]];
    [menu addItem:[NSMenuItem separatorItem]];

    [menu addItem:[self itemWithTitle:@"Sign In to CampusOS…" action:@selector(signInAction)]];
    [menu addItem:[self itemWithTitle:@"Open CampusOS" action:@selector(openCampusOS)]];

    NSMenuItem *hint = [[NSMenuItem alloc] initWithTitle:@"Hold ⌘ and drag to move a widget"
                                                  action:nil keyEquivalent:@""];
    hint.enabled = NO;
    [menu addItem:hint];

    [menu addItem:[NSMenuItem separatorItem]];

    NSMenuItem *quit = [[NSMenuItem alloc] initWithTitle:@"Quit CampusOS Widgets"
                                                  action:@selector(quit) keyEquivalent:@"q"];
    quit.target = self;
    [menu addItem:quit];
}

#pragma mark Menu actions

- (void)showAllWidgets {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    for (NSString *kind in WidgetKinds()) {
        [defaults setBool:YES forKey:[@"visible." stringByAppendingString:kind]];
        [self.windows[kind] orderFrontRegardless];
    }
}

- (void)hideAllWidgets {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    for (NSString *kind in WidgetKinds()) {
        [defaults setBool:NO forKey:[@"visible." stringByAppendingString:kind]];
        [self.windows[kind] orderOut:nil];
    }
}

- (void)toggleWidget:(NSMenuItem *)sender {
    NSString *kind = sender.representedObject;
    if (!kind) return;
    BOOL next = ![self isVisible:kind];
    [[NSUserDefaults standardUserDefaults] setBool:next
                                            forKey:[@"visible." stringByAppendingString:kind]];
    if (next) {
        [self.windows[kind] orderFrontRegardless];
    } else {
        [self.windows[kind] orderOut:nil];
    }
}

- (void)selectSkin:(NSMenuItem *)sender {
    NSString *key = sender.representedObject;
    if (!key) return;
    [[NSUserDefaults standardUserDefaults] setObject:key forKey:@"skin"];
    [self reloadAll];
}

- (void)selectSize:(NSMenuItem *)sender {
    NSString *preset = sender.representedObject;
    if (!preset) return;
    [[NSUserDefaults standardUserDefaults] setObject:preset forKey:@"size"];

    CGFloat scale = ScaleForPreset(preset);
    for (NSString *kind in WidgetKinds()) {
        WidgetWindow *window = self.windows[kind];
        if (!window) continue;
        NSRect old = window.frame;
        NSSize base = BaseSizeForKind(kind);
        NSSize size = NSMakeSize(base.width * scale, base.height * scale);
        NSRect frame = NSMakeRect(old.origin.x, old.origin.y + old.size.height - size.height,
                                  size.width, size.height);
        [window setFrame:frame display:YES animate:YES];
        [window saveFrame];
    }
}

- (void)toggleFloat {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    [defaults setBool:![self floats] forKey:@"float"];
    [self applyWindowOptions];
}

- (void)toggleAllSpaces {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    [defaults setBool:![self allSpaces] forKey:@"allSpaces"];
    [self applyWindowOptions];
}

- (void)resetPositions {
    NSUserDefaults *defaults = [NSUserDefaults standardUserDefaults];
    for (NSString *kind in WidgetKinds()) {
        [defaults removeObjectForKey:[@"frame." stringByAppendingString:kind]];
        WidgetWindow *window = self.windows[kind];
        [window setFrame:[self defaultFrameForKind:kind] display:YES animate:YES];
        [window saveFrame];
    }
}

- (void)signInAction {
    [self openSignIn];
}

- (void)openCampusOS {
    [[NSWorkspace sharedWorkspace] openURL:[NSURL URLWithString:kBaseURL]];
}

- (void)quit {
    [NSApp terminate:nil];
}

#pragma mark Window management

- (void)restoreVisibility {
    for (NSString *kind in WidgetKinds()) {
        if ([self isVisible:kind]) {
            [self.windows[kind] orderFrontRegardless];
        } else {
            [self.windows[kind] orderOut:nil];
        }
    }
}

- (void)applyWindowOptions {
    NSWindowLevel level = [self floats]
        ? NSFloatingWindowLevel
        : (NSWindowLevel)(CGWindowLevelForKey(kCGDesktopIconWindowLevelKey) + 1);

    NSWindowCollectionBehavior behavior =
        NSWindowCollectionBehaviorIgnoresCycle | NSWindowCollectionBehaviorStationary;
    if ([self allSpaces]) {
        behavior |= NSWindowCollectionBehaviorCanJoinAllSpaces;
    }
    for (NSString *kind in WidgetKinds()) {
        [self.windows[kind] applyLevel:level behavior:behavior];
    }
}

- (void)reloadAll {
    NSString *skin = [self currentSkin];
    for (NSString *kind in WidgetKinds()) {
        [self.windows[kind] loadSkin:skin];
    }
}

- (BOOL)frameIntersectsScreen:(NSRect)frame {
    for (NSScreen *screen in [NSScreen screens]) {
        if (NSIntersectsRect(screen.visibleFrame, frame)) return YES;
    }
    return NO;
}

- (NSRect)defaultFrameForKind:(NSString *)kind {
    NSScreen *screen = [NSScreen mainScreen];
    if (!screen) return NSMakeRect(0, 0, BaseSizeForKind(kind).width, BaseSizeForKind(kind).height);

    NSRect visible = screen.visibleFrame;
    CGFloat scale = ScaleForPreset([self currentSize]);
    CGFloat gap = 16;
    CGFloat topInset = 48;
    CGFloat rightInset = 24;

    CGFloat col1Width = MAX(BaseSizeForKind(@"today").width, BaseSizeForKind(@"week").width) * scale;
    CGFloat col2Width = MAX(BaseSizeForKind(@"focus").width, BaseSizeForKind(@"alerts").width) * scale;

    CGFloat x2 = visible.origin.x + visible.size.width - rightInset - col2Width;
    CGFloat x1 = x2 - gap - col1Width;
    CGFloat top = visible.origin.y + visible.size.height - topInset;

    NSSize size = BaseSizeForKind(kind);
    size.width *= scale;
    size.height *= scale;

    if (x1 < visible.origin.x + 16) {
        CGFloat width = MAX(col1Width, col2Width);
        CGFloat x = visible.origin.x + visible.size.width - rightInset - width;
        CGFloat y = top;
        for (NSString *other in WidgetKinds()) {
            NSSize otherSize = BaseSizeForKind(other);
            otherSize.width *= scale;
            otherSize.height *= scale;
            if ([other isEqualToString:kind]) {
                return NSMakeRect(x, y - otherSize.height, width, otherSize.height);
            }
            y -= otherSize.height + gap;
        }
        return NSMakeRect(x, top - size.height, width, size.height);
    }

    if ([kind isEqualToString:@"today"]) {
        return NSMakeRect(x1, top - size.height, col1Width, size.height);
    }
    if ([kind isEqualToString:@"week"]) {
        NSSize today = BaseSizeForKind(@"today");
        today.height *= scale;
        return NSMakeRect(x1, top - today.height - gap - size.height, col1Width, size.height);
    }
    if ([kind isEqualToString:@"focus"]) {
        return NSMakeRect(x2, top - size.height, col2Width, size.height);
    }
    NSSize focus = BaseSizeForKind(@"focus");
    focus.height *= scale;
    return NSMakeRect(x2, top - focus.height - gap - size.height, col2Width, size.height);
}

- (void)installDragMonitor {
    [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskLeftMouseDown
                                          handler:^NSEvent *(NSEvent *event) {
        if ((event.modifierFlags & NSEventModifierFlagCommand) &&
            [event.window isKindOfClass:[WidgetWindow class]]) {
            [(WidgetWindow *)event.window performWindowDragWithEvent:event];
            return nil;
        }
        return event;
    }];
}

#pragma mark Sign in

- (void)openSignIn {
    if (self.signInWindow) {
        [self.signInWindow makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
        return;
    }

    WKWebViewConfiguration *configuration = [[WKWebViewConfiguration alloc] init];
    configuration.websiteDataStore = [WKWebsiteDataStore defaultDataStore];
    WKWebView *webView = [[WKWebView alloc] initWithFrame:NSMakeRect(0, 0, 940, 720)
                                            configuration:configuration];
    webView.navigationDelegate = self;

    NSWindow *window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 940, 720)
                                                   styleMask:(NSWindowStyleMaskTitled |
                                                              NSWindowStyleMaskClosable |
                                                              NSWindowStyleMaskMiniaturizable |
                                                              NSWindowStyleMaskResizable)
                                                     backing:NSBackingStoreBuffered
                                                       defer:NO];
    window.title = @"Sign in to CampusOS";
    window.contentView = webView;
    window.releasedWhenClosed = NO;
    window.delegate = self;
    [window center];

    self.signInWindow = window;
    self.signInWebView = webView;
    [webView loadRequest:[NSURLRequest requestWithURL:
        [NSURL URLWithString:[kBaseURL stringByAppendingString:@"/login"]]]];
    [window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];

    // Next.js changes the URL with the History API after sign-in, which does
    // not fire a navigation callback. Poll the address so the sign-in window
    // closes and the widgets refresh as soon as the session exists.
    self.signInPoll = [NSTimer scheduledTimerWithTimeInterval:0.6
                                                       target:self
                                                     selector:@selector(checkSignIn)
                                                     userInfo:nil
                                                      repeats:YES];
}

- (void)checkSignIn {
    if (!self.signInWebView) {
        [self.signInPoll invalidate];
        self.signInPoll = nil;
        return;
    }
    NSURL *url = self.signInWebView.URL;
    if (url && ![url.path isEqualToString:@"/login"]) {
        [self closeSignIn];
        [self reloadAll];
    }
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if (webView != self.signInWebView || !webView.URL) return;
    if (![webView.URL.path isEqualToString:@"/login"]) {
        [self closeSignIn];
        [self reloadAll];
    }
}

- (void)closeSignIn {
    [self.signInPoll invalidate];
    self.signInPoll = nil;
    [self.signInWindow orderOut:nil];
    self.signInWindow = nil;
    self.signInWebView = nil;
}

- (void)windowWillClose:(NSNotification *)notification {
    if (notification.object == self.signInWindow) {
        [self.signInPoll invalidate];
        self.signInPoll = nil;
        self.signInWindow = nil;
        self.signInWebView = nil;
    }
}

@end

#pragma mark - Entry point

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSApplication *application = [NSApplication sharedApplication];
        AppDelegate *delegate = [[AppDelegate alloc] init];
        application.delegate = delegate;
        [application run];
    }
    return 0;
}
