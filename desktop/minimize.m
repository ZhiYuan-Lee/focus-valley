// Only the main process can attach this action, using its own BrowserWindow handle.
#import <AppKit/AppKit.h>
#import <objc/runtime.h>
#include <node_api.h>
#include <string.h>

@interface ValleyMinimize : NSObject
@property(nonatomic, weak) NSWindow *window;
@property(nonatomic) NSUInteger attempt;
@end

@implementation ValleyMinimize
- (void)didMiniaturize:(NSNotification *)notification {
    self.attempt++;
}
- (void)minimize:(id)sender {
    NSWindow *window = self.window;
    if (!window || !window.isVisible || window.isMiniaturized) return;
    NSUInteger attempt = ++self.attempt;
    [window miniaturize:sender];
    // A working Dock sends didMiniaturize. Some desktop sessions silently
    // ignore this call even for a regular AppKit window.
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{
        if (attempt == self.attempt && window.isVisible && !window.isMiniaturized &&
            NSApp.isActive && !(window.styleMask & NSWindowStyleMaskFullScreen)) {
            [NSApp hide:nil];
        }
    });
}
@end

static napi_value attach(napi_env env, napi_callback_info info) {
    size_t count = 1, size = 0;
    napi_value args[1];
    void *bytes = NULL;
    napi_get_cb_info(env, info, &count, args, NULL, NULL);
    if (count != 1 || napi_get_buffer_info(env, args[0], &bytes, &size) != napi_ok ||
        size != sizeof(void *)) {
        napi_throw_type_error(env, NULL, "Expected an NSView handle");
        return NULL;
    }
    void *handle = NULL;
    memcpy(&handle, bytes, sizeof(handle));
    NSWindow *window = ((__bridge NSView *)handle).window;
    NSButton *button = [window standardWindowButton:NSWindowMiniaturizeButton];
    if (!button) {
        napi_throw_error(env, NULL, "Window has no minimize button");
        return NULL;
    }
    ValleyMinimize *action = [ValleyMinimize new];
    action.window = window;
    static char key;
    objc_setAssociatedObject(window, &key, action, OBJC_ASSOCIATION_RETAIN_NONATOMIC);
    [[NSNotificationCenter defaultCenter] addObserver:action selector:@selector(didMiniaturize:)
        name:NSWindowDidMiniaturizeNotification object:window];
    button.target = action;
    button.action = @selector(minimize:);
    return NULL;
}
NAPI_MODULE_INIT() {
    napi_value function;
    napi_create_function(env, "attach", NAPI_AUTO_LENGTH, attach, NULL, &function);
    return function;
}
