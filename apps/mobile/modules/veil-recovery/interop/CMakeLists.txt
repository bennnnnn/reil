cmake_minimum_required(VERSION 3.22)
if(POLICY CMP0135)
  cmake_policy(SET CMP0135 NEW)
endif()
project(VeilRecoveryInterop LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include(FetchContent)
set(TINK_BUILD_TESTS OFF CACHE BOOL "" FORCE)
FetchContent_Declare(
  tink
  URL https://github.com/tink-crypto/tink-cc/archive/refs/tags/v3.0.0.tar.gz
  DOWNLOAD_EXTRACT_TIMESTAMP TRUE
  URL_HASH SHA256=b48727dbb7fbb5deefedf2683e01e97d674b5351c5c257f6a1d92acd511c03e7
)
FetchContent_MakeAvailable(tink)

add_executable(veil_stream_tool stream_tool.cc)
target_link_libraries(veil_stream_tool PRIVATE tink::tink)
